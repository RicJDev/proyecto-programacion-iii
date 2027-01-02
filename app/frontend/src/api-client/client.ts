import createClient from 'openapi-fetch';
import type { paths } from './schema';

export const apiClient = createClient<paths>({
    baseUrl: 'http://localhost:3000/api', // Verifica el puerto en el que corre tu backend
});