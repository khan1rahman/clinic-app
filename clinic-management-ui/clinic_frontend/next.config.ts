import type { NextConfig } from "next";

const apiInternalUrl = process.env.API_INTERNAL_URL ?? "http://127.0.0.1:8000";

const nextConfig: NextConfig = {
  async rewrites() {
    return [
      {
        source: "/api/appointments/:id",
        destination: `${apiInternalUrl}/appointments/:id`
      },
      {
        source: "/api/visits/:id",
        destination: `${apiInternalUrl}/visits/:id`
      },
      {
        source: "/api/measurements/:id",
        destination: `${apiInternalUrl}/measurements/:id`
      },
      {
        source: "/api/habits/:id",
        destination: `${apiInternalUrl}/habits/:id`
      },
      {
        source: "/api/personal-history/:id",
        destination: `${apiInternalUrl}/personal-history/:id`
      },
      {
        source: "/api/allergies/:id",
        destination: `${apiInternalUrl}/allergies/:id`
      },
      {
        source: "/api/:path*",
        destination: `${apiInternalUrl}/:path*`
      }
    ];
  }
};

export default nextConfig;
