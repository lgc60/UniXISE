import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "path";
import fs from "fs";

const dirSrc = path.resolve("./src");
const dirDist = path.join(dirSrc, "dist");

function trovaIndex(dir) {
    const risultati = {};

    for (const elemento of fs.readdirSync(dir, { withFileTypes: true })) {
        const percorso = path.join(dir, elemento.name);

        // esclude le pagine generate dalla build precedente
        if (percorso === dirDist) continue;

        if (elemento.isDirectory()) {
            Object.assign(risultati, trovaIndex(percorso));
        } else if (elemento.name === "index.html") {
            const relativo = path.relative(dirSrc, percorso);
            const chiave = relativo
                .replace(/\\/g, "/")
                .replace(/\/index\.html$/, "")
                .replace(/^index\.html$/, "home");

            risultati[chiave] = percorso;
        }
    }

    return risultati;
}

function pagineReact() {
    return {
        name: "pagine-react",

        configureServer(server) {
            server.middlewares.use((req, res, next) => {
                let url = req.url.split("?")[0];

                if (!url.endsWith("/")) {
                    url += "/";
                }

                if (url === "/") {
                    url = "/";
                }

                const percorsoIndex = path.join(
                    dirSrc,
                    url,
                    "index.html"
                );

                if (fs.existsSync(percorsoIndex)) {
                    req.url = url + "index.html";
                }

                next();
            });
        }
    };
}

export default defineConfig({
    root: dirSrc,
    envDir: path.resolve(__dirname),

    plugins: [
        react(),
        pagineReact()
    ],

    resolve: {
        dedupe: ["react", "react-dom"],
        alias: {
            react: path.resolve("./node_modules/react"),
            "react-dom": path.resolve("./node_modules/react-dom")
        }
    },

    server: {
        proxy: {
            "/api": {
                target: "http://localhost:3000",
                changeOrigin: true
            },
            "/css": {
                target: "http://localhost:3000",
                changeOrigin: true
            },
            "/js": {
                target: "http://localhost:3000",
                changeOrigin: true
            },
            "/uploads": {
            target: "http://localhost:3000",
            changeOrigin: true
            }
        },
        allowedHosts: true
    },

    build: {
        rollupOptions: {
            input: trovaIndex(dirSrc)
        }
    }
});