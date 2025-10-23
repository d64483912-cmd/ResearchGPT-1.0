import { messageDispatcher } from './lib/services/messageDispatcher';
messageDispatcher.initialize();

import ReactDOM from 'react-dom/client';

import '@bprogress/core/css';
import './index.css';

import { App } from './App';
import { buildContainer, Container } from './container';

declare global {
  interface Window {
    container: Container;
  }
}

async function main() {
  const root = ReactDOM.createRoot(document.getElementById('root') as HTMLElement);

  const container = await buildContainer();
  window.container = container;

  root.render(<App container={container} />);

  if ('scrollRestoration' in history) {
    history.scrollRestoration = 'manual';
  }

  const events = new EventSource('/events');
  events.addEventListener('reload', (e) => {
    window.location.reload();
  });
}

main();
