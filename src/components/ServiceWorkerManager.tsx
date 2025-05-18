
import { useState, useEffect } from 'react';
import { Workbox } from 'workbox-window';
import { toast } from '@/components/ui/sonner';

function ServiceWorkerManager() {
  const [waitingServiceWorker, setWaitingServiceWorker] = useState<ServiceWorker | null>(null);
  const [updateAvailable, setUpdateAvailable] = useState(false);

  useEffect(() => {
    if ('serviceWorker' in navigator) {
      const wb = new Workbox('/service-worker.js');

      // Add event listeners to detect new service worker updates
      wb.addEventListener('waiting', (event) => {
        setWaitingServiceWorker(event.sw);
        setUpdateAvailable(true);
        
        toast.info(
          "Update available!", 
          { 
            description: "Refresh to access the latest features.",
            action: {
              label: "Update Now",
              onClick: () => {
                if (waitingServiceWorker) {
                  waitingServiceWorker.postMessage({ type: 'SKIP_WAITING' });
                }
                window.location.reload();
              }
            }
          }
        );
      });

      // Register the service worker after listeners are added
      wb.register()
        .catch(error => {
          console.error('Service worker registration failed:', error);
        });

      return () => {
        // No cleanup necessary for service worker
      };
    }
  }, [waitingServiceWorker]);

  return null; // This component doesn't render anything
}

export default ServiceWorkerManager;
