import { type RouteConfig, index, route } from "@react-router/dev/routes";
export default [index("routes/home.tsx"), route("demo", "routes/demo.tsx"), route("studio","routes/studio.tsx"), route("studio/:slug","routes/studio-edit.tsx"), route("i/:slug","routes/guest.tsx")] satisfies RouteConfig;
