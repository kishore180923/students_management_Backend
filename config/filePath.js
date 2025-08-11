import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const config = {
    storagePath: process.env.STORAGE_PATH || path.join(__dirname, '../../external_storage/students'),
};