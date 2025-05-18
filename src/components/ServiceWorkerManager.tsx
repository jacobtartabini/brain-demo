
import { useEffect } from 'react';
import { toast } from '@/components/ui/sonner';

function ServiceWorkerManager() {
  useEffect(() => {
    if ('serviceWorker' in navigator) {
      // Register service worker
      window.addEventListener('load', () => {
        navigator.serviceWorker.register('/service-worker.js')
          .then(registration => {
            console.log('ServiceWorker registration successful with scope: ', registration.scope);
            
            // Handle updates
            registration.addEventListener('updatefound', () => {
              const newWorker = registration.installing;
              
              if (newWorker) {
                newWorker.addEventListener('statechange', () => {
                  if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
                    // New content is available, show notification
                    toast.info(
                      "Update available!", 
                      { 
                        description: "Refresh to access the latest features.",
                        action: {
                          label: "Update Now",
                          onClick: () => {
                            newWorker.postMessage({ type: 'SKIP_WAITING' });
                            window.location.reload();
                          }
                        }
                      }
                    );
                  }
                });
              }
            });
          })
          .catch(error => {
            console.error('Service worker registration failed:', error);
          });
      });

      // Listen for controller change
      let refreshing = false;
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        if (!refreshing) {
          refreshing = true;
          window.location.reload();
        }
      });
    }
  }, []);

  return null; // This component doesn't render anything
}

export default ServiceWorkerManager;
