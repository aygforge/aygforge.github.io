// Kepçe Ustası — Alpha 0.3 giriş noktası (yerel/itch.io derlemesi: font ve kütüphaneler pakette).
import '@fontsource/fredoka/600.css';
import '@fontsource/fredoka/700.css';
import { bootGame } from './boot.js';

bootGame({ registerServiceWorker: import.meta.env.PROD });
