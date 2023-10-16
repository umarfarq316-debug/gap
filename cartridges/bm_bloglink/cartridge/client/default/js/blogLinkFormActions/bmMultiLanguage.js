'use strict';

/**
 *  Property of OSF GLOBAL SERVICES INC. , an OSF Digital company. OSF remains the sole owner of all right, title and interest in the software. Do not copy, sell, reverse engineer or otherwise attempt to derive or obtain information about the functioning, manufacture or operation therein.
 */

window.$ = window.jQuery;

const helper = require('./helpers.js');
/**
 * @description The input that will be rendered
 * @param {*} inputValue The input value
 * @returns {*} newMultiLanguageRuleRow
 */
function renderInput(inputValue) {
    $('.js-multilanguage-header').show();
    const newMultiLanguageRuleRow = `<tr class='js-multilanguage-row'>
            <td><input type='text' class='multilanguage__url--input js-multilanguage__url--input'
            value='${inputValue.url.replace(/\s/g, '')}' readonly/></td>
            <td><input type='text' class='multilanguage__url--input js-multilanguage__url--input'
            value='${inputValue.name}' readonly/></td>
            <td><input type='text' class='multilanguage__url--input js-multilanguage__url--input'
            value='${inputValue.type}' readonly/></td>
            <td><input type='text' class='multilanguage__url--input js-multilanguage__url--input'
            value='${inputValue.locale}' readonly/></td>
            <td><button class='multilanguage__url--remove js-multilanguage__url--remove'
            type='button'>Remove</button>
            </td>
            </tr>`;

    return newMultiLanguageRuleRow;
}

/**
 * @description update multi language handler
 * @returns {void}
 */
function handleMultiLanguageUpdate() {
    let multiLanguageFormInput = $('.js-multilanguage__form--input');
    let multiLanguageUrls = [];
    const inputs = $('.js-multilanguage__url--input');
    for (let i = 0; i < inputs.length; i += 4) {
        let firstValue = inputs[i].value;
        let secondValue = inputs[i + 1].value;
        let thirdValue = inputs[i + 2].value;
        let fourthValue = inputs[i + 3].value;
        if (firstValue && secondValue && thirdValue && fourthValue) {
            multiLanguageUrls.push(JSON.stringify({
                url: firstValue,
                name: secondValue,
                type: thirdValue,
                locale: fourthValue
            }));
        }
    }
    multiLanguageFormInput.val(JSON.stringify(multiLanguageUrls));
}

/**
 * @description Remove functionality handling
 * @returns {void}
 */
function handleRemoveElement() {
    const removeBtn = $('.js-multilanguage__url--remove');
    const rowQuery = '.js-multilanguage-row';
    const header = $('.js-multilanguage-header');
    helper.handleRemoveElement(removeBtn, rowQuery, header, handleMultiLanguageUpdate);
}

/**
 * @description The input that will be added
 * @param {*} inputValue The value of the input to be added
 * @returns {void}
 */
function addNewInput(inputValue) {
    let multiLanguageContainer = $('.js-multilanguage-table-body');
    const multiLanguageInput = renderInput(inputValue);
    multiLanguageContainer.append(multiLanguageInput);
    handleRemoveElement();
}

/**
 * @description Add functionality handling
 * @returns {void}
 */
function handleAddMultiLanguage() {
    $('.js-add-multilanguage__url').on('click', function () {
        let validFields = true;
        let inputsValue = $('.js-multilanguage__input--input');

        for (let i = 0; i < inputsValue.length; i += 4) {
            let inputValue = {
                url: inputsValue[i].value,
                name: inputsValue[i + 1].value,
                type: inputsValue[i + 2].value,
                locale: inputsValue[i + 3].value
            };
            let inputPattern = {
                url: inputsValue[i].pattern,
                name: inputsValue[i + 1].pattern,
                locale: inputsValue[i + 3].pattern
            };

            let urlInvalidInput = $('.js-multilanguage-url-invalid');
            let nameInvalidInput = $('.js-multilanguage-name-invalid');
            let localeInvalidInput = $('.js-multilanguage-locale-invalid');

            let validUrl = helper.checkIValidInput(inputValue.url, inputPattern.url, urlInvalidInput);
            let validName = helper.checkIValidInput(inputValue.name, inputPattern.name, nameInvalidInput);
            let validLocale = helper.checkIValidInput(inputValue.locale, inputPattern.locale, localeInvalidInput);

            validFields = validUrl && validName && validLocale;
            if (validFields) {
                addNewInput(inputValue);
                inputsValue[i].value = '';
                inputsValue[i + 1].value = '';
                inputsValue[i + 2].value = '';
                inputsValue[i + 3].value = '';
            }
        }
        if (validFields) {
            handleMultiLanguageUpdate();
        }
    });
}

/**
 * @description Parse inputs
 * @returns {void}
 */
function parseInputData() {
    const formInput = $('.js-multilanguage__form--input');
    helper.parseInputData(formInput, true, addNewInput);
}

/**
 * @description Initialize
 * @returns {void}
 */
function init() {
    handleAddMultiLanguage();
    handleRemoveElement();
    parseInputData();
}
module.exports = {
    init: init
};
