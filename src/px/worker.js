import { paint } from './paint.js';
self.onmessage = async e => { const { id, j } = e.data, r = paint(j); try { const bmp = await createImageBitmap(new ImageData(r.data, r.w, r.h)); self.postMessage({ id, w: r.w, h: r.h, ax: r.ax, ay: r.ay, bmp }, [bmp]); } catch (err) { self.postMessage({ id, ...r }, [r.data.buffer]); } };
