import random
import math
import numpy as np
from flask import Flask, request, jsonify
from flask_cors import CORS

app = Flask(__name__)
CORS(app)

# ── Genetic color definitions ──────────────────────────────────────────────
COLOR_TRAITS = {
    'blue':   {'iq': 1.4,  'eq': 1.0, 'speed': 1.0, 'size': 1.0, 'atp_eff': 1.0},
    'green':  {'iq': 1.0,  'eq': 1.4, 'speed': 1.0, 'size': 1.0, 'atp_eff': 1.0},
    'yellow': {'iq': 1.0,  'eq': 1.0, 'speed': 1.0, 'size': 1.0, 'atp_eff': 1.5},
    'orange': {'iq': 1.1,  'eq': 1.1, 'speed': 1.1, 'size': 1.1, 'atp_eff': 1.1},
    'red':    {'iq': 1.0,  'eq': 1.0, 'speed': 1.5, 'size': 1.0, 'atp_eff': 1.0},
    'purple': {'iq': 1.0,  'eq': 1.0, 'speed': 0.9, 'size': 1.5, 'atp_eff': 1.0},
    'cyan':   {'iq': 1.1,  'eq': 1.0, 'speed': 1.2, 'size': 1.0, 'atp_eff': 1.0},
    'white':  {'iq': 1.3,  'eq': 1.3, 'speed': 1.0, 'size': 1.0, 'atp_eff': 1.2},
}
COLOR_LIST = list(COLOR_TRAITS.keys())

HEX_MAP = {
    'blue':   '#4f8ef7',
    'green':  '#1d9e75',
    'yellow': '#e0a800',
    'orange': '#e07820',
    'red':    '#e24b4a',
    'purple': '#9b59b6',
    'cyan':   '#00bcd4',
    'white':  '#e2e8f0',
}


# ── Organism classes ───────────────────────────────────────────────────────
class Prey:
    def __init__(self, color=None):
        self.color = color or random.choice(COLOR_LIST)
        mods = COLOR_TRAITS[self.color]
        self.size  = max(0.3, random.gauss(1.0, 0.15) * mods['size'])
        self.speed = max(0.3, random.gauss(1.0, 0.15) * mods['speed'])
        self.iq    = max(0.3, random.gauss(1.0, 0.15) * mods['iq'])
        self.eq    = max(0.3, random.gauss(1.0, 0.15) * mods['eq'])
        self.atp_eff = mods['atp_eff']
        self.age   = 0
        self.x     = random.uniform(0, 100)
        self.y     = random.uniform(0, 100)

    def mutate(self, rate):
        self.size  = max(0.1, self.size  + random.gauss(0, rate))
        self.speed = max(0.1, self.speed + random.gauss(0, rate))
        self.iq    = max(0.1, self.iq    + random.gauss(0, rate))
        self.eq    = max(0.1, self.eq    + random.gauss(0, rate))
        if random.random() < rate * 2:
            self.color = random.choice(COLOR_LIST)
            self.atp_eff = COLOR_TRAITS[self.color]['atp_eff']


class Predator:
    def __init__(self):
        self.size  = max(0.5, random.gauss(1.2, 0.2))
        self.speed = max(0.5, random.gauss(1.1, 0.2))
        self.x     = random.uniform(0, 100)
        self.y     = random.uniform(0, 100)
        self.hunger = 0

    def hunt_radius(self):
        return 8 * self.speed


# ── Simulation engine ──────────────────────────────────────────────────────
def simulate(cfg):
    generations     = cfg.get('generations', 100)
    atp_count       = cfg.get('atp_count', 40)
    pred_ratio      = cfg.get('predator_ratio', 0.15)
    pred_ratio_cap  = cfg.get('predator_ratio_cap', 0.40)
    kill_cap_frac   = cfg.get('kill_cap_fraction', 0.25)
    mut_rate        = cfg.get('mutation_rate', 0.05)
    events_cfg      = cfg.get('events', {})

    # Initial population
    init_prey = 80
    prey_list = [Prey() for _ in range(init_prey)]
    pred_count = max(2, int(init_prey * pred_ratio))
    pred_list  = [Predator() for _ in range(pred_count)]

    # Output arrays
    pop_arr       = []
    pred_pop_arr  = []
    size_arr      = []
    speed_arr     = []
    iq_arr        = []
    eq_arr        = []
    std_size_arr  = []
    std_speed_arr = []
    std_iq_arr    = []
    std_eq_arr    = []
    kills_arr     = []
    atp_eaten_arr = []
    d_pred_arr    = []
    d_starv_arr   = []
    d_age_arr     = []
    d_clim_arr    = []
    immig_arr     = []
    colors_arr    = []
    spatial       = {}
    event_list    = []

    for g in range(generations):
        # ── Events ──
        active_event = None
        for ev_name, ev_gen in events_cfg.items():
            if ev_gen and int(ev_gen) == g:
                active_event = ev_name
                event_list.append({'generation': g, 'name': ev_name.replace('_', ' ').title()})

        # Apply event effects
        plague_kill = cold_kill = famine_kill = 0
        extra_mut = 0.0

        if active_event == 'plague':
            n_kill = max(0, int(len(prey_list) * 0.4))
            dead = random.sample(prey_list, min(n_kill, len(prey_list)))
            for d in dead: prey_list.remove(d)
            plague_kill = len(dead)

        elif active_event == 'cold_snap':
            survivors = []
            for p in prey_list:
                if p.size > 0.9 or random.random() < 0.4:
                    survivors.append(p)
                else:
                    cold_kill += 1
            prey_list = survivors

        elif active_event == 'famine':
            atp_count = max(5, int(atp_count * 0.3))

        elif active_event == 'mutation':
            extra_mut = 0.15

        # ── ATP food placed randomly ──
        atp_positions = [
            {'x': random.uniform(0, 100), 'y': random.uniform(0, 100)}
            for _ in range(atp_count)
        ]

        # ── Move prey (random walk + flee predators) ──
        for p in prey_list:
            p.age += 1
            dx = random.gauss(0, p.speed * 2)
            dy = random.gauss(0, p.speed * 2)
            # Flee nearest predator
            for pred in pred_list:
                dist = math.hypot(p.x - pred.x, p.y - pred.y)
                if dist < pred.hunt_radius() * 1.5 and dist > 0:
                    flee_scale = p.speed * p.iq * 3 / dist
                    dx += (p.x - pred.x) * flee_scale
                    dy += (p.y - pred.y) * flee_scale
            p.x = max(0, min(100, p.x + dx))
            p.y = max(0, min(100, p.y + dy))

        # ── Prey eat ATP ──
        atp_remaining = list(atp_positions)
        atp_eaten_this_gen = 0
        for p in prey_list:
            for atp in list(atp_remaining):
                if math.hypot(p.x - atp['x'], p.y - atp['y']) < 5 * p.atp_eff:
                    atp_remaining.remove(atp)
                    atp_eaten_this_gen += 1
                    break

        # ── Predators hunt ──
        kill_cap = max(1, int(len(prey_list) * kill_cap_frac))
        kills_this_gen = 0
        pred_atp_this = 0
        dead_prey = set()

        for pred in pred_list:
            if kills_this_gen >= kill_cap:
                break
            pred.x = max(0, min(100, pred.x + random.gauss(0, pred.speed * 3)))
            pred.y = max(0, min(100, pred.y + random.gauss(0, pred.speed * 3)))

            # Hunt nearest prey
            for i, p in enumerate(prey_list):
                if i in dead_prey: continue
                dist = math.hypot(p.x - pred.x, p.y - pred.y)
                # Escape chance based on speed + IQ
                escape_chance = min(0.9, (p.speed * 0.5 + p.iq * 0.3) / (pred.speed + 0.1))
                if dist < pred.hunt_radius() and random.random() > escape_chance:
                    dead_prey.add(i)
                    kills_this_gen += 1
                    pred.hunger = 0
                    if kills_this_gen >= kill_cap:
                        break

            # Predator eats stray ATP too
            for atp in list(atp_remaining):
                if math.hypot(pred.x - atp['x'], pred.y - atp['y']) < 5:
                    atp_remaining.remove(atp)
                    pred_atp_this += 1
                    break

        # Remove killed prey
        prey_list = [p for i, p in enumerate(prey_list) if i not in dead_prey]

        # ── Death by age / starvation ──
        age_dead = starv_dead = 0
        survivors = []
        for p in prey_list:
            max_age = 12 + p.size * 3
            if p.age > max_age:
                age_dead += 1
            elif random.random() < 0.05 / (p.atp_eff * 0.8 + 0.2):
                starv_dead += 1
            else:
                survivors.append(p)
        prey_list = survivors

        # ── Reproduction ──
        n_prey = len(prey_list)
        carrying = 200
        birth_rate = max(0, 1.5 * (1 - n_prey / carrying))
        new_prey = []
        for p in prey_list:
            if random.random() < birth_rate * (p.eq * 0.4 + 0.6):
                child = Prey(color=p.color)
                child.size  = p.size
                child.speed = p.speed
                child.iq    = p.iq
                child.eq    = p.eq
                child.x     = p.x + random.gauss(0, 3)
                child.y     = p.y + random.gauss(0, 3)
                child.mutate(mut_rate + extra_mut)
                new_prey.append(child)
        prey_list.extend(new_prey)

        # ── Immigration if prey collapses ──
        immig = 0
        if len(prey_list) < 10:
            for _ in range(15):
                prey_list.append(Prey())
            immig = 15

        # ── Predator population control ──
        total = len(prey_list) + len(pred_list)
        current_ratio = len(pred_list) / max(1, total)
        if current_ratio > pred_ratio_cap:
            # Starvation thins predators
            excess = int((current_ratio - pred_ratio_cap) * len(pred_list))
            pred_list = pred_list[excess:]
        elif len(pred_list) < 2 and len(prey_list) > 20:
            pred_list.append(Predator())
        elif random.random() < 0.3 and current_ratio < pred_ratio * 1.2:
            pred_list.append(Predator())

        # ── Record stats ──
        n = len(prey_list)
        sizes  = [p.size  for p in prey_list] or [0]
        speeds = [p.speed for p in prey_list] or [0]
        iqs    = [p.iq    for p in prey_list] or [0]
        eqs    = [p.eq    for p in prey_list] or [0]

        pop_arr.append(n)
        pred_pop_arr.append(len(pred_list))
        size_arr.append(float(np.mean(sizes)))
        speed_arr.append(float(np.mean(speeds)))
        iq_arr.append(float(np.mean(iqs)))
        eq_arr.append(float(np.mean(eqs)))
        std_size_arr.append(float(np.std(sizes)))
        std_speed_arr.append(float(np.std(speeds)))
        std_iq_arr.append(float(np.std(iqs)))
        std_eq_arr.append(float(np.std(eqs)))
        kills_arr.append(kills_this_gen)
        atp_eaten_arr.append(pred_atp_this)
        d_pred_arr.append(kills_this_gen)
        d_starv_arr.append(starv_dead)
        d_age_arr.append(age_dead)
        d_clim_arr.append(plague_kill + cold_kill)
        immig_arr.append(immig)

        # Color distribution snapshot
        color_counts = {}
        for p in prey_list:
            color_counts[p.color] = color_counts.get(p.color, 0) + 1
        colors_arr.append({k: HEX_MAP[k] for k in color_counts})

        # Spatial snapshot (sample up to 120 prey for performance)
        sample_prey = random.sample(prey_list, min(120, len(prey_list)))
        spatial[g] = {
            'prey': [
                {'x': p.x, 'y': p.y, 'size': p.size, 'color': HEX_MAP[p.color]}
                for p in sample_prey
            ],
            'predators': [
                {'x': p.x, 'y': p.y, 'size': p.size}
                for p in pred_list
            ],
            'atp': atp_remaining[:atp_count],
        }

        # Restore famine ATP next gen
        if active_event == 'famine':
            atp_count = cfg.get('atp_count', 40)

    return {
        'pop':           pop_arr,
        'pred_pop':      pred_pop_arr,
        'size':          size_arr,
        'speed':         speed_arr,
        'iq':            iq_arr,
        'eq':            eq_arr,
        'std_size':      std_size_arr,
        'std_speed':     std_speed_arr,
        'std_iq':        std_iq_arr,
        'std_eq':        std_eq_arr,
        'pred_kills':    kills_arr,
        'pred_atp_eaten': atp_eaten_arr,
        'd_pred':        d_pred_arr,
        'd_starv':       d_starv_arr,
        'd_age':         d_age_arr,
        'd_clim':        d_clim_arr,
        'immigration':   immig_arr,
        'colors':        colors_arr,
        'event_list':    event_list,
        'spatial':       spatial,
    }


@app.route('/api/simulate', methods=['POST'])
def api_simulate():
    try:
        cfg = request.get_json(force=True)
        if not cfg:
            return jsonify({'error': 'No config provided'}), 400
        result = simulate(cfg)
        return jsonify(result)
    except Exception as e:
        import traceback
        return jsonify({'error': str(e), 'trace': traceback.format_exc()}), 500


@app.route('/api/health', methods=['GET'])
def health():
    return jsonify({'status': 'ok'})


if __name__ == '__main__':
    import os
    port = int(os.environ.get('PORT', 5001))
    app.run(port=port, debug=False)
