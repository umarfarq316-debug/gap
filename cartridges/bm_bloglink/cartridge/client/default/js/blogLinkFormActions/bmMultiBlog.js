
'use strict';

/**
 *  Property of OSF GLOBAL SERVICES INC. , an OSF Digital company. OSF remains the sole owner of all right, title and interest in the software. Do not copy, sell, reverse engineer or otherwise attempt to derive or obtain information about the functioning, manufacture or operation therein.
 */

window.$ = window.jQuery;

const helper = require('./helpers.js');
/**
 * @description The input that will be rendered
 * @param {*} inputValue - The input value
 * @returns {*} newMultiblogRuleRow
 */
function renderInput(inputValue) {
    $('.js-multiblog-header').show();
    const newMultiblogRuleRow = `<tr class='js-multiblog-row'>
            <td><input type='text' class='multiblog__url--input js-multiblog__url--input'
            value='${inputValue.url.replace(/\s/g, '')}' readonly/></td>
            <td><input type='text' class='multiblog__url--input js-multiblog__url--input'
            value='${inputValue.name}' readonly/></td>
            <td><input type='text' class='multiblog__url--input js-multiblog__url--input'
            value='${inputValue.type}' readonly/></td>
            <td><button class='multiblog__url--remove js-multiblog__url--remove'
            type='button'>Remove</button>
            </td>
            </tr>`;

    return newMultiblogRuleRow;
}

/**
 * @description update multi blogs handler
 * @returns {void}
 */
function handleMultiBlogUpdate() {
    const multiBlogFormInput = $('.js-multiblog__form--input');
    const multiBlogUrls = [];
    const inputs = $('.js-multiblog__url--input');
    for (let i = 0; i < inputs.length; i += 3) {
        let firstValue = inputs[i].value;
        let secondValue = inputs[i + 1].value;
        let thirdValue = inputs[i + 2].value;
        if (firstValue && secondValue && thirdValue) {
            multiBlogUrls.push(JSON.stringify({
                url: firstValue,
                name: secondValue,
                type: thirdValue
            }));
        }
    }
    multiBlogFormInput.val(JSON.stringify(multiBlogUrls));
}

/**
 * @description Remove functionality handling
 * @returns {void}
 */
function handleRemoveElement() {
    const removeBtn = $('.js-multiblog__url--remove');
    const rowQuery = '.js-multiblog-row';
    const header = $('.js-multiblog-header');
    helper.handleRemoveElement(removeBtn, rowQuery, header, handleMultiBlogUpdate);
}

/**
 * @description The input that will be added
 * @param {*} inputValue The value of the input to be added
 * @returns {void}
 */
function addNewInput(inputValue) {
    const multiBlogContainer = $('.js-multiblog-table-body');
    const multiBlogInput = renderInput(inputValue);
    multiBlogContainer.append(multiBlogInput);
    handleRemoveElement();
}

/**
 * @description Add functionality handling
 * @returns {void}
 */
function handleAddMultiBlog() {
    $('.js-add-multiblog__url').on('click', function () {
        let validFields = true;
        const inputsValue = $('.js-multiblog__input--input');

        for (let i = 0; i < inputsValue.length; i += 3) {
            let inputValue = {
                url: inputsValue[i].value,
                name: inputsValue[i + 1].value,
                type: inputsValue[i + 2].value
            };
            let inputPattern = {
                url: inputsValue[i].pattern,
                name: inputsValue[i + 1].pattern
            };

            let urlInvalidInput = $('.js-multiblog-url-invalid');
            let nameInvalidInput = $('.js-multiblog-name-invalid');

            let validUrl = helper.checkIValidInput(inputValue.url, inputPattern.url, urlInvalidInput);
            let validName = helper.checkIValidInput(inputValue.name, inputPattern.name, nameInvalidInput);

            validFields = validUrl && validName;
            if (validFields) {
                addNewInput(inputValue);
                inputsValue[i].value = '';
                inputsValue[i + 1].value = '';
                inputsValue[i + 2].value = '';
            }
        }
        if (validFields) {
            handleMultiBlogUpdate();
        }
    });
}

/**
 * @description Parse inputs
 * @returns {void}
 */
function parseInputData() {
    const formInput = $('.js-multiblog__form--input');
    helper.parseInputData(formInput, true, addNewInput);
}

/**
 * @description Initialize
 * @returns {void}
 */
function init() {
    handleAddMultiBlog();
    handleRemoveElement();
    parseInputData();
}

module.exports = {
    init: init
};
