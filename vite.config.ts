import { defineConfig } from 'vite';
export default defineConfig({ base: './', server: { port: 5186, strictPort: true, watch: { ignored: ['**/ios/**','**/.build/**','**/godot/**','**/.godot/**','**/.godot-xdg/**','**/artifacts/**','**/*.gd','**/*.gdshader','**/*.tscn'] } }, preview: { port: 5186, strictPort: true } });
