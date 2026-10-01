export default {
  // Tailwind v4 runs Lightning CSS internally and prefixes on its own, so
  // autoprefixer is dead weight here.
  plugins: { '@tailwindcss/postcss': {} },
};
