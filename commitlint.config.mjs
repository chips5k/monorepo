export default {
  extends: ['@commitlint/config-conventional'],
  rules: {
    'scope-enum': [1, 'always', ['portfolio', 'repos', 'ci', 'deps', 'security', 'docs', 'root']],
  },
};
