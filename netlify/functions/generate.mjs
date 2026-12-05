/* Netlify Function: POST /.netlify/functions/generate
   The shared key lives in the GEMINI_API_KEY environment variable, never in the page. */
import { getStore } from '@netlify/blobs';
import { handleGenerate } from '../lib/generate-core.mjs';

export default async (req, context) => handleGenerate(req, {
  ip: context.ip,
  store: getStore({ name: 'daily-letters', consistency: 'strong' }),
  env: process.env
});
