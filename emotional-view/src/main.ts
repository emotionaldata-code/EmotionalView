import './style.css';
import { SceneManager } from './core/SceneManager';
import { PageBridge } from './bridge/PageBridge';

const app = document.getElementById('app')!;
const sceneManager = new SceneManager(app);

async function refresh() {
  try {
    const elements = await PageBridge.fetchElements();
    sceneManager.renderElements(elements);
  } catch (error) {
    console.error('Failed to fetch elements:', error);
  }
}

// Initial fetch
refresh();

// Refresh on click or panel visibility
window.addEventListener('click', refresh);

// Also refresh when window gets focus (often happens when switching back from inspected page)
window.addEventListener('focus', refresh);
