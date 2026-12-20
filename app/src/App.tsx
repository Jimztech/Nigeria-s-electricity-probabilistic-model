import Hero from './components/Hero';
import Situation from './components/Situation';
import Comparison from './components/Comparison';
import ModelSection from './components/ModelSection';
import Scenarios from './components/Scenarios';
import Simulator from './components/Simulator';
import { Priors, Limitations, References } from './components/Closing';

const NAV = [['situation', 'Current situation'], ['comparison', 'African comparison'], ['model', 'Statistical model'], ['scenarios', 'Future scenarios'], ['simulator', 'Simulator'], ['priors', 'Priors vs model'], ['limitations', 'Limitations'], ['references', 'References']];

export default function App() {
  return (
    <>
      <Hero />
      <nav style={{ position: 'sticky', top: 0, zIndex: 5, background: 'var(--bg)', borderBottom: '1px solid var(--rule)' }}>
        <div className="wrap scroll" style={{ display: 'flex', gap: 20, padding: '12px clamp(16px,4vw,40px)', whiteSpace: 'nowrap', fontSize: 14.5 }}>
          <b style={{ fontFamily: 'var(--serif)' }}>Nigeria's Electricity Future</b>
          {NAV.map(([id, l]) => <a key={id} href={`#${id}`} style={{ color: 'var(--ink)', textDecoration: 'none' }}>{l}</a>)}
        </div>
      </nav>
      <main>
        <section id="intro" style={{ borderTop: 0 }}>
          <div className="wrap grid2">
            <div>
              <h2>The question</h2>
              <p>What is the probability that Nigeria achieves near-universal household electricity access, and reliable, continuous supply, by 2076?</p>
              <p>Reliable power shapes everything from clinics and cold chains to small manufacturing and evening study. Nigeria has Africa's largest population, but around 87 million Nigerians still lived without access in 2024. Most of those connected cannot count on power when they need it.</p>
            </div>
            <div>
              <h2>The scope</h2>
              <p><b>Two outcomes:</b> A, ≥99% of the population with access (World Bank EG.ELC.ACCS.ZS); B, households averaging ≥22 hours of supply a day.</p>
              <p><b>Comparators:</b> Algeria, Egypt, Ghana, Kenya, Morocco, Rwanda and South Africa, 2000–2025. <b>Model training:</b> 95 countries. <b>Horizon:</b> 2025–2076, 10,000 simulations per scenario.</p>
            </div>
          </div>
        </section>
        <Situation />
        <Comparison />
        <ModelSection />
        <Scenarios />
        <Simulator />
        <Priors />
        <Limitations />
        <References />
      </main>
    </>
  );
}
