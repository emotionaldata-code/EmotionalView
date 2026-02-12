import type { ElementData } from '../types';

export class PageBridge {
  static async fetchElements(): Promise<ElementData[]> {
    return new Promise((resolve, reject) => {
      chrome.devtools.inspectedWindow.eval(
        `(() => {
          const existing = document.getElementById('emotional-view-highlight');
          if (existing) existing.remove();

          const getDepth = (el) => {
            let d = 0;
            let parent = el.parentElement;
            while (parent) {
              d++;
              parent = parent.parentElement;
            }
            return d;
          };

          const ignoredTags = ['HTML', 'BODY', 'HEAD', 'SCRIPT', 'STYLE', 'LINK', 'META'];
          const elements = document.querySelectorAll('*');
          window.__emotionalElements = Array.from(elements);
          
          return window.__emotionalElements.reduce((acc, el, index) => {
            if (ignoredTags.includes(el.tagName)) return acc;
            
            const rect = el.getBoundingClientRect();
            if (rect.width === 0 || rect.height === 0) return acc;

            const style = window.getComputedStyle(el);
            if (style.display === 'none' || style.visibility === 'hidden') return acc;

            acc.push({
              id: index,
              tagName: el.tagName,
              x: rect.left,
              y: rect.top,
              width: rect.width,
              height: rect.height,
              color: style.backgroundColor,
              zIndex: style.zIndex === 'auto' ? 0 : parseInt(style.zIndex),
              depth: getDepth(el)
            });
            return acc;
          }, []);
        })()`,
        (result: any, isException) => {
          if (isException) {
            reject(isException);
          } else {
            resolve(result);
          }
        }
      );
    });
  }

  static highlightElement(id: number) {
    chrome.devtools.inspectedWindow.eval(
      `(() => {
        let overlay = document.getElementById('emotional-view-highlight');
        if (!overlay) {
          overlay = document.createElement('div');
          overlay.id = 'emotional-view-highlight';
          overlay.style.cssText = 'position:fixed;pointer-events:none;z-index:2147483647;border:2px solid #00ff00;background:rgba(0,255,0,0.2);box-sizing:border-box;transition:all 0.1s ease;';
          document.body.appendChild(overlay);
        }
        
        const el = window.__emotionalElements[${id}];
        if (el) {
          const rect = el.getBoundingClientRect();
          Object.assign(overlay.style, {
            top: rect.top + 'px',
            left: rect.left + 'px',
            width: rect.width + 'px',
            height: rect.height + 'px',
            display: 'block'
          });
        }
      })()`
    );
  }

  static clearHighlight() {
    chrome.devtools.inspectedWindow.eval(
      `(() => {
        const overlay = document.getElementById('emotional-view-highlight');
        if (overlay) overlay.style.display = 'none';
      })()`
    );
  }
}
