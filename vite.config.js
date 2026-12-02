import { defineConfig, normalizePath } from "vite";
import { viteStaticCopy } from "vite-plugin-static-copy";
import vue from "@vitejs/plugin-vue";
import path from "path";

const dirSrc    = "./src";
const dirAssets = normalizePath( path.resolve( import.meta.dirname, `${dirSrc}/assets` ));

// https://vitejs.dev/config/
export default defineConfig({
    base: "./",
    plugins: [
        vue(),
        viteStaticCopy({
            targets: [
                {
                    src: `${dirAssets}`,
                    dest: "assets",
                    rename: { stripBase: 2 }, // strips src/assets
                },
            ]
        }),
    ],
    build: {
        cssCodeSplit: false, // inline CSS into JS chunk
    },
    resolve: {
        alias: {
            "@": path.resolve( import.meta.dirname, dirSrc ),
        },
    },
});
