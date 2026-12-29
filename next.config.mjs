/** @type {import('next').NextConfig} */
const nextConfig = {
  // The CMS is a plain HTML page in public/admin, so give it a short address.
  async rewrites() {
    return [{ source: "/admin", destination: "/admin/index.html" }];
  },
};

export default nextConfig;
