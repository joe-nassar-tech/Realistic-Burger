# STACK · Realistic Burger

A browser-based 3D burger builder built with React, TypeScript, Vite, React Three Fiber, Drei, Three.js and GSAP. Assemble a custom burger, rotate it, reorder the fillings and wrap it for a local demo cart.

The application runs entirely in the browser. All models, fonts and ingredient images are bundled locally. No API keys, environment variables, database or payment service are required.

## Development environment

| Tool | Tested version | Project configuration |
| --- | --- | --- |
| Node.js | 22.24.0 | `.node-version` |
| pnpm | 12.29.0 | `packageManager` in `package.json` |
| Git | Any current release | HTTPS clone |

Use a browser with WebGL 2 and hardware acceleration for the 3D view. If WebGL is unavailable, the builder uses image layers and keeps the cart accessible.

## Clone and run

With Git, Node.js and pnpm installed, run the following commands.

```sh
git clone https://github.com/joe-nassar-tech/Realistic-Burger.git
cd Realistic-Burger
node --version
pnpm --version
pnpm install --frozen-lockfile
pnpm dev
```

Open [localhost:5173](http://localhost:5173/) or the URL printed by Vite. Press **Ctrl+C** in the terminal to stop the server.

### Try the builder

1. Start with the $8.80 House Stack or select **Build from scratch**.
2. Select an ingredient to add a layer. Open **Layers** to remove a filling or move it with the arrow buttons. **Undo** reverses the last change.
3. Drag the burger to rotate it, or use the rotation button. A fourth patty triggers a collapse and restores the last valid recipe.
4. Select **Wrap it** to save a burger to the bag. Edit its recipe or quantity before reviewing the demo order.

The bag persists in `localStorage` under `stackCart`. Checkout never takes payment or submits an order.

## Checks and production build

| Command | Purpose |
| --- | --- |
| `pnpm typecheck` | Check TypeScript without emitting files |
| `pnpm test` | Test pricing, stacking, undo, cart updates and motion |
| `pnpm build` | Type-check and bundle the application into `dist/` |
| `pnpm preview` | Serve the production build locally after building |

To run the browser test, start `pnpm dev` on port 5173 and run the following in a second terminal with Google Chrome installed.

```sh
pnpm exec node tests/shop.mjs
```

On macOS or Linux, use `NO_GL=1 pnpm exec node tests/shop.mjs` to test the image fallback.

## Source guide

| File | Responsibility |
| --- | --- |
| [src/main.tsx](src/main.tsx) | Builder controls, action queue, audio and cart |
| [src/recipe.ts](src/recipe.ts) | Ingredient IDs, prices in cents, stacking heights and history |
| [src/Stage.tsx](src/Stage.tsx) | Model loading, camera framing, lighting and wrapper geometry |
| [src/motion.ts](src/motion.ts) | Layer poses, drops, impacts and recovery |
| [src/DeveloperSidebar.tsx](src/DeveloperSidebar.tsx) | Developer links and the accessible sidebar toggle |
| [src/style.css](src/style.css) | Layout, colors and responsive styles |

### Model quality

The builder loads one GLB from `public/models/` at startup. It selects the lighter model for screens up to 760 CSS pixels wide or devices reporting four or fewer logical processors. Use [full detail](http://localhost:5173/?quality=full) or [mobile detail](http://localhost:5173/?quality=mobile) to test a specific asset.

When replacing a model, preserve the named ingredient groups in both files. Update the rest heights in `src/recipe.ts` to match the model. The difference between adjacent heights determines how much space each filling occupies.
