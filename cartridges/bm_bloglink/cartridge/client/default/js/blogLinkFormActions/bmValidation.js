'use strict';

/**
 *  Property of OSF GLOBAL SERVICES INC. , an OSF Digital company. OSF remains the sole owner of all right, title and interest in the software. Do not copy, sell, reverse engineer or otherwise attempt to derive or obtain information about the functioning, manufacture or operation therein.
 */

window.$ = window.jQuery;

/**
 * @description Validate the inputs of the form
 * @returns {boolean} - returns true if all inputs are valid or false otherwise
 */
function validateInputs() {
    const inputsArray = $('.js-dashboard__form input:not(:hidden):not(.js-no-validation)');
    let response = true;
    inputsArray.each((index, element) => {
        const pattern = new RegExp($(element).attr('pattern'));
        const isValid = pattern.test($(element).val());
        if (!isValid) {
            const parentDiv = $(element).closest('div');
            const form = $('.js-dashboard__form');
            $(parentDiv).children('div.is-invalid').show();
            form.children('div.error-message').show();
            window.scrollTo(0, 0);
            response = false;
        }
    });
    return response;
}

/**
 * @description Validate Submit
 * @returns {void}
 */
function validateSubmit() {
    const submitBtn = $('.js-save-config-btn');
    submitBtn.on('click', (e) => {
        if (!validateInputs()) {
            e.preventDefault();
        }
    });
}

/**
 * @description Initialize
 * @returns {void}
 */
 function init() {
    validateSubmit();
    $(document).ready(function () {
        $('textarea').each(function () {
            $(this).val($(this).val().trim());
        }
    );
});
}

module.exports = {
    init: init
};
