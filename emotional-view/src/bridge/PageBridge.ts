export interface ElementData {
    id: number;
    tagName: string;
    x: number;
    y: number;
    width: number;
    height: number;
    color: string;
    zIndex: number;
    depth: number;
}

export class PageBridge {
    static async fetchElements(): Promise<ElementData[]> {
        return new Promise((resolve, reject) => {
            chrome.devtools.inspectedWindow.eval(
                `(() => {
          const existing = document.getElementById('emotional-view-highlight');
          if (existing) existing.remove();

          function getDepth(el) {
            let d = 0;
            let parent = el.parentElement;
            while (parent) {
              d++;
              parent = parent.parentElement;
            }
            return d;
          }

          const elements = document.querySelectorAll('*');
          window.__emotionalElements = Array.from(elements);
          
          return window.__emotionalElements.map((el, index) => {
            const rect = el.getBoundingClientRect();
            const style = window.getComputedStyle(el);
            return {
              id: index,
              tagName: el.tagName,
              x: rect.left,
              y: rect.top,
              width: rect.width,
              height: rect.height,
              color: style.backgroundColor,
              zIndex: style.zIndex === 'auto' ? 0 : parseInt(style.zIndex),
              depth: getDepth(el)
            };
          });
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
          overlay.style.position = 'fixed';
          overlay.style.pointerEvents = 'none';
          overlay.style.zIndex = '2147483647';
          overlay.style.border = '2px solid #00ff00';
          overlay.style.backgroundColor = 'rgba(0, 255, 0, 0.2)';
          overlay.style.boxSizing = 'border-box';
          overlay.style.transition = 'all 0.1s ease';
          document.body.appendChild(overlay);
        }
        
        const el = window.__emotionalElements[${id}];
        if (el) {
          const rect = el.getBoundingClientRect();
          overlay.style.top = rect.top + 'px';
          overlay.style.left = rect.left + 'px';
          overlay.style.width = rect.width + 'px';
          overlay.style.height = rect.height + 'px';
          overlay.style.display = 'block';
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
