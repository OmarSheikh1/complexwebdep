# Fibonacci React Client

Upgraded from Create React App to React 19, Vite, React Router 7, Axios and Vitest.
The original Home/Fibonacci and Other Page screens and relative API paths are retained.

## Run locally

Use Node.js 24 LTS or a newer supported version.

```sh
npm ci
npm start
```

Open http://localhost:3000. Start your Express API on port 5000.
Vite's development proxy forwards /api/values/* to http://localhost:5000/values/*.
To use a different server, set the API_PROXY_TARGET environment variable:

```sh
API_PROXY_TARGET=http://server:5000 npm start
```

In Docker Compose, replace server with your actual API service name.
If you already use nginx to route /api to Express, the existing reverse proxy can
continue routing these requests (it must strip the /api prefix).

## Tests and build

```sh
npm test
npm run build
```

Vite writes production files to build/ to retain compatibility with your
existing nginx Dockerfile. The dev server listens on 0.0.0.0:3000.

Production nginx must proxy /api/ to Express and serve index.html for client-side
routes such as /otherpage. For development HMR through nginx, configure WebSocket
forwarding for Vite instead of the old CRA /sockjs-node endpoint.

For container builds, install the development dependencies with npm ci before
running npm run build. The production nginx image only needs the build/ files.

After submitting an index, the client reloads the stored indexes and values.
The Redis worker computes results asynchronously, so pending results may require
a later reload of the page.
