module.exports = {
    extends: "stylelint-config-sass-guidelines",

    rules: { 
        indentation: 4, 
        "string-quotes": ["double", { avoidEscape: false }], 
        'number-no-trailing-zeros': null,
        "order/properties-alphabetical-order": null,
        'selector-no-qualifying-type': null,
        'property-no-vendor-prefix': null,
        'value-no-vendor-prefix': null,
        'selector-max-compound-selectors': 5,
        'max-nesting-depth': 5
    },
};