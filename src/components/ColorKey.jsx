import React from 'react'
import './ColorKey.css'

const GENES = [
  {
    color: '#5a8fd0',
    name: 'Blue',
    adv: 'High IQ — superior foraging & escape planning',
    weak: 'Lower size; vulnerable to large predators',
  },
  {
    color: '#1d8a68',
    name: 'Green',
    adv: 'High EQ — group alarm signals & cooperation',
    weak: 'Struggles alone in sparse populations',
  },
  {
    color: '#c49a00',
    name: 'Yellow',
    adv: 'ATP efficiency — 50% better food use, famine-proof',
    weak: 'Slower; easier to catch in open ground',
  },
  {
    color: '#c07020',
    name: 'Orange',
    adv: 'Balanced traits — adapts to all environments',
    weak: 'No dominant edge; outcompeted by specialists',
  },
  {
    color: '#b03838',
    name: 'Red',
    adv: 'High speed — fastest escape from predators',
    weak: 'High energy cost; starves faster in famines',
  },
  {
    color: '#7a4a9e',
    name: 'Purple',
    adv: 'Large size — resists kills & cold snaps',
    weak: 'Slow; lower reproduction rate',
  },
  {
    color: '#209ab0',
    name: 'Cyan',
    adv: 'High mutation rate — evolves fastest under stress',
    weak: 'Unstable genome; higher harmful mutation risk',
  },
  {
    color: '#9098a8',
    name: 'White',
    adv: 'High IQ + EQ combined — thrives in stable eras',
    weak: 'Rare; collapses under disease or climate shocks',
  },
]

export default function ColorKey() {
  return (
    <div className="color-key">
      <div className="key-header">Gene Color Key</div>
      <div className="key-body">
        {GENES.map(g => (
          <div key={g.color} className="key-row">
            <span className="key-dot" style={{ background: g.color }} />
            <div className="key-info">
              <span className="key-name">{g.name}</span>
              <span className="key-adv">+ {g.adv}</span>
              <span className="key-weak">− {g.weak}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
