import './style.css';
import { PageBridge } from './bridge/PageBridge';
import { Viewer } from './core/Viewer';
import { EntityManager } from './core/EntityManager';
import { InteractionManager } from './core/InteractionManager';

// DOM Elements
const appDiv = document.getElementById('app')!;
const loadingOverlay = document.getElementById('loading-overlay')!;
const refreshBtn = document.getElementById('refresh-btn')!;

// App State
const viewer = new Viewer(appDiv);
const entityManager = new EntityManager(viewer.scene);
const interaction = new InteractionManager(viewer.camera, viewer.renderer.domElement);

// Event Handlers
async function refresh() {
  loadingOverlay.classList.add('visible');
  console.log('Refreshing content...');

  try {
    const elements = await PageBridge.fetchElements();
    const maxDepth = entityManager.createElements(elements);
    interaction.setTarget((maxDepth * 80) / 2);
  } catch (error) {
    console.error('Failed to refresh:', error);
  } finally {
    // Smooth transition for loading state
    setTimeout(() => {
      loadingOverlay.classList.remove('visible');
    }, 300);
  }
}

// Wire up Interaction
interaction.onHover = (id) => {
  if (id !== null) {
    PageBridge.highlightElement(id);
  } else {
    PageBridge.clearHighlight();
  }
};

// Start Animation Loop
function animate() {
  requestAnimationFrame(animate);
  interaction.update(viewer.camera, entityManager.children);
  viewer.render();
}

// Initial Setup
animate();
refresh();

// External Refresh Triggers
refreshBtn.addEventListener('click', () => {
  console.log('Manual refresh requested');
  refresh();
});

chrome.devtools.network.onNavigated.addListener(() => {
  console.log('Page navigated, waiting for load...');
  setTimeout(refresh, 1000);
});
