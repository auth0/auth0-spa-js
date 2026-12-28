// @ts-check
import eslint from '@eslint/js';
import { defineConfig, globalIgnores } from 'eslint/config';
import security from 'eslint-plugin-security';
import tseslint from 'typescript-eslint';

export default defineConfig(
  globalIgnores(['**/__mocks__/**']),
  eslint.configs.recommended,
  tseslint.configs.recommended,
  security.configs.recommended,
  {
    rules: {
      // Intentional `catch {}` blocks swallow storage errors on purpose.
      'no-empty': ['error', { allowEmptyCatch: true }],
      // `let handler; ...; handler = fn` is used when closures need the
      // variable before it is assigned.
      'prefer-const': ['error', { ignoreReadBeforeAssign: true }],
      // `cond && fn()` and `cond ? a() : b()` are used as statements.
      '@typescript-eslint/no-unused-expressions': [
        'error',
        { allowShortCircuit: true, allowTernary: true }
      ],
      // `_` marks a value that is intentionally dropped, e.g. `{ type: _, ...rest }`.
      '@typescript-eslint/no-unused-vars': [
        'error',
        { varsIgnorePattern: '^_' }
      ],
      // Public option types such as `PopupLoginOptions` extend a base type
      // with no new members; they stay as named interfaces for the docs.
      '@typescript-eslint/no-empty-object-type': [
        'error',
        { allowInterfaces: 'with-single-extends' }
      ],
      // Existing code uses `any` in many places, including public types in
      // global.ts. Changing those would change the public API, so warn only.
      '@typescript-eslint/no-explicit-any': 'warn'
    }
  }
);
