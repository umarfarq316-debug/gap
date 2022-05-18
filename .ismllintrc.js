// Please check all available configurations and rules
// at https://www.npmjs.com/package/isml-linter.

module.exports = {
    rootDir: "./cartridges",
    ignore: ["app_storefront_base", "styleguide.isml"],
    rules: {
        // Line by line rules;
        // "enforce-isprint"  : {}, // Known issue, will be fixed on v6.0.0;
        "enforce-require": {},
        "no-br": {},
        "no-git-conflict": {},
        "no-import-package": {},
        //"no-inline-style": {},
        "no-space-only-lines": {},
        "no-tabs": {},
        "no-trailing-spaces": {},
        "max-lines": {},

        // Tree rules;
        indent: {
            standAloneClosingChars : {
                nonSelfClosingTag : "always", // Default;
            }
        },
        "no-redundant-context": {},
        "leading-iscontent": {},
        "max-depth": {},
        "no-hardcode": {
            except: ["(", ")", "[", "]", '"', "'", "/", "+", "-", "*", ":", ",", ".", "|"],
        },
        "no-require-in-loop": {},
        "one-element-per-line": {
            except: ["non-tag"]
        },
        "leading-iscache": {},
        "no-deprecated-attrs": {},
        "contextual-attrs": {},
        "custom-tags": {},
        "eslint-to-isscript": {},
        "no-iselse-slash": {},
        "empty-eof": {},
        //"align-isset": {},
        "disallow-tags": {
            values: ["br", "style", "iframe"],
        },
        "enforce-security": {},

        // Other
        // "lowercase-filename": {},
    },
};