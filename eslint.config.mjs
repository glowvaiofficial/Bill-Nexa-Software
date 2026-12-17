import { defineConfig, globalIgnores } from 'eslint/config';
import nextVitals from 'eslint-config-next/core-web-vitals';
import nextTypescript from 'eslint-config-next/typescript';

// `next lint` was removed in Next 16, so linting runs through the ESLint CLI: npm run lint (also run by CI).
//
// Real mistakes are errors and fail the check. The rules below are style or React-compiler advice that this code base
// breaks in many places (hundreds of `any` types, state set inside effects, components defined inside components). They
// are warnings so they show up without blocking work; fix them as the files are touched, then promote the rule to an error.
const advice = 'warn';

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTypescript,
  {
    rules: {
      '@typescript-eslint/no-explicit-any': advice,
      '@typescript-eslint/no-unused-vars': advice,
      'react/no-unescaped-entities': advice,
      'react-hooks/set-state-in-effect': advice,
      'react-hooks/purity': advice,
      'react-hooks/static-components': advice,
      'react-hooks/immutability': advice,
      'react-hooks/preserve-manual-memoization': advice,
    },
  },
  // The live and screenshot scripts are plain Node scripts, not app code.
  { files: ['scripts/**', 'tests/live/**'], rules: { '@typescript-eslint/no-unused-vars': 'off' } },
  globalIgnores(['.next/**', 'out/**', 'build/**', 'next-env.d.ts', 'node_modules/**', '.kilo/**', 'coverage/**', 'mobile/**']),
]);

export default eslintConfig;
