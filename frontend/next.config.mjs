const backend = (process.env.BACKEND_URL || 'http://localhost:5000').replace(/\/$/, '');
const nextConfig = {
  async rewrites() { return [{ source: '/api/:path*', destination: backend + '/api/:path*' }]; },
  poweredByHeader: false,
};
export default nextConfig;
