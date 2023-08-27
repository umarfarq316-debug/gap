'use strict';

/**
 *  Property of OSF GLOBAL SERVICES INC. , an OSF Digital company. OSF remains the sole owner of all right, title and interest in the software. Do not copy, sell, reverse engineer or otherwise attempt to derive or obtain information about the functioning, manufacture or operation therein.
 */

window.$ = window.jQuery;

const helper = require('./helpers.js');
/**
 * @description The input that will be rendered
 * @param {*} inputValue The input value
 * @returns {*} newMainCategoryRow
 */
function renderInput(inputValue) {
    $('.js-main-category-header').show();
    const newMainCategoryRow = `<tr class='js-main-category-row'>
            <td><input type='text'
            class='main-categories__element--input js-main-categories__element--input'
            value='${inputValue}' readonly/></td>
            <td><button class='main-categories__element--remove js-main-categories__element--remove'
            type='button'>Remove</button>
            </td>
            </tr>`;

    return newMainCategoryRow;
}

/**
 * @description update categories handler
 * @returns {void}
 */
function handleMainCategoriesUpdate() {
    const mainCategoriesFormInput = $('.js-main-categories__form--input');
    const mainCategoriesData = [];
    const input = $('.js-main-categories__element--input');
    for (let i = 0; i < input.length; i += 1) {
        mainCategoriesData.push(input[i].value);
    }
    mainCategoriesFormInput.val(JSON.stringify(mainCategoriesData));
}

/**
 * @description Disable add button when more than 4 values are entered
 * @returns {void}
 */
function handleDisableAddButton() {
    const totalInputs = $('.js-main-categories__element--input');
    const maxNumberOfCategories = 3;
    if (totalInputs.length > maxNumberOfCategories) {
        $('.js-add-main-category').prop('disabled', true);
    }
}

/**
 * @description Remove functionality handling
 * @returns {void}
 */
function handleRemoveElement() {
    const removeBtn = $('.js-main-categories__element--remove');
    const rowQuery = '.js-main-category-row';
    const header = $('.js-main-category-header');
    helper.handleRemoveElement(removeBtn, rowQuery, header, handleMainCategoriesUpdate);
}

/**
 * @description The input that will be added
 * @param {*} inputValue The value of the input to be added
 * @returns {void}
 */
function addNewInput(inputValue) {
    const invalidInput = $('.js-main-categories__input--input').next();
    const pattern = new RegExp($('.js-main-categories__input--input').attr('pattern'));
    if (inputValue.match(pattern)) {
        invalidInput.hide();
        const mainCategoriesContainer = $('.js-main-categories-table-body');
        const mainCategoriesInput = renderInput(inputValue);
        mainCategoriesContainer.append(mainCategoriesInput);
        handleRemoveElement();

        return true;
    }
    invalidInput.show();

    return false;
}

/**
 * @description Add functionality handling
 * @returns {void}
 */
function handleAddMainCategories() {
    $('.js-add-main-category').on('click', function () {
        const inputsValue = $('.js-main-categories__input--input');

        for (let i = 0; i < inputsValue.length; i += 1) {
            addNewInput(inputsValue[i].value);
            inputsValue[i].value = '';
        }
        handleMainCategoriesUpdate();
        handleDisableAddButton();
    });
}

/**
 * @description Parse inputs
 * @returns {void}
 */
function parseInputData() {
    const formInput = $('.js-main-categories__form--input');
    helper.parseInputData(formInput, false, addNewInput);
}

/**
 * @description Initialize
 * @returns {void}
 */
function init() {
    handleAddMainCategories();
    handleRemoveElement();
    parseInputData();
    handleDisableAddButton();
}

module.exports = {
    init: init
};
