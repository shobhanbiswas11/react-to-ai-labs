import path from 'node:path';
import type { NextConfig } from 'next';

const config: NextConfig = {
  // the labs share one node_modules one folder up
  devIndicators: false,
  turbopack: { root: path.join(__dirname, '..') },
};
export default config;
