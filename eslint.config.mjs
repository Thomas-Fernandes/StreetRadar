import js from '@eslint/js';
import nextCoreWebVitals from 'eslint-config-next/core-web-vitals';
import nextTypescript from 'eslint-config-next/typescript';
import prettierConfig from 'eslint-config-prettier';

/**
 * eslint-config-next 16 ships native flat config, so the FlatCompat bridge this
 * file used with v15 is gone. The shareable configs are imported directly.
 */
const eslintConfig = [
    {
        ignores: ['.next/**', 'node_modules/**', 'out/**', 'next-env.d.ts'],
    },

    js.configs.recommended,
    ...nextCoreWebVitals,
    ...nextTypescript,

    {
        rules: {
            // The codebase currently has zero escape hatches from the type system.
            // These rules exist to keep it that way, not to fix an existing problem.
            '@typescript-eslint/no-explicit-any': 'error',
            '@typescript-eslint/ban-ts-comment': 'error',
            '@typescript-eslint/no-unused-vars': [
                'error',
                { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
            ],

            // console.warn and console.error are legitimate in the tile layers,
            // where a provider endpoint can fail at runtime. console.log is not.
            'no-console': ['error', { allow: ['warn', 'error'] }],
        },
    },

    // Must stay last: disables every stylistic rule that would fight Prettier.
    prettierConfig,
];

export default eslintConfig;
