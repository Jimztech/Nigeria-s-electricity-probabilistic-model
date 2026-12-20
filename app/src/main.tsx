import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './theme.css';

/** Catches render errors so a failure shows a message instead of a blank page. */
class Boundary extends React.Component<{ children: React.ReactNode }, { err: string | null }> {
  state = { err: null as string | null };
  static getDerivedStateFromError(e: Error) { return { err: e.message }; }
  render() { return this.state.err ? <div style={{ padding: 40 }}><h2>Something went wrong</h2><p>{this.state.err}</p></div> : this.props.children; }
}
createRoot(document.getElementById('root')!).render(<Boundary><App /></Boundary>);
