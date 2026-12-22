// The finished site goes in the root of the repo, because GitHub Pages serves it from there.
// Never empty that folder: it also holds .git, CNAME and this source.
export default {
  build: { outDir: "..", emptyOutDir: false },
};
