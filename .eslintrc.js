module.exports = {
    env: {
        browser: true,
        commonjs: true,
        es2021: true,
    },
    extends: ["eslint:recommended"],
    parserOptions: {
        ecmaVersion: 12,
    },
    rules: {
        "array-bracket-spacing": ["error", "never"],
        "comma-spacing": ["error", { before: false, after: true }],
        "eol-last": ["error", "always"],
        "func-style": "off",
        "global-require": "off",
        "keyword-spacing": ["error", { before: true, after: true }],
        "linebreak-style": 0,
        "no-bitwise": "off",
        "no-plusplus": "off",
        "no-unused-vars": ["error", { argsIgnorePattern: "^_" }],
        "prefer-const": "off",
        "prefer-spread": "off",
        indent: ["error", 4, { SwitchCase: 1 }],
        quotes: ["error", "double"],
        radix: ["error", "always"],
        semi: ["error", "always"],
        "space-before-blocks": ["error", "always"],
        "space-before-function-paren": ["error", { anonymous: "always", named: "never", asyncArrow: "always" }],
        "space-in-parens": ["error", "never"],
    },
    "globals": {
        "$": true,
        "session": true,
        "empty": true
    }
};
