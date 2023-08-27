'use strict';

/**
 *  Property of OSF GLOBAL SERVICES INC. , an OSF Digital company. OSF remains the sole owner of all right, title and interest in the software. Do not copy, sell, reverse engineer or otherwise attempt to derive or obtain information about the functioning, manufacture or operation therein.
 */

window.$ = window.jQuery;

const helper = require('./helpers.js');
/**
 * @description The input that will be rendered
 * @param {*} inputValue - input to be rendered
 * @returns {*} newPopularArticleRow
 */
function renderInput(inputValue) {
    $('.js-popular-article-header').show();
    const newPopularArticleRow = `<tr class='js-popular-article-row'>
            <td><input type='text' class='popular-article__element--input js-popular-article__element--input'
            value='${inputValue}' readonly/></td>
            <td><button class='popular-article__element--remove js-popular-article__element--remove'
            type='button'>Remove</button>
            </td>
            </tr>`;

    return newPopularArticleRow;
}

/**
 * @description update popular articles handler
 * @returns {void}
 */
function handlePopularArticleUpdate() {
    const popularArticleFormInput = $('.js-popular-article__form--input');
    let popularArticleData = [];
    const input = $('.js-popular-article__element--input');
    for (let i = 0; i < input.length; i += 1) {
        popularArticleData.push(input[i].value);
    }
    popularArticleFormInput.val(JSON.stringify(popularArticleData));
}

/**
 * @description remove functionality handling
 * @returns {void}
 */
function handleRemoveElement() {
    const removeBtn = $('.js-popular-article__element--remove');
    const rowQuery = '.js-popular-article-row';
    const header = $('.js-popular-article-header');
    helper.handleRemoveElement(removeBtn, rowQuery, header, handlePopularArticleUpdate);
}

/**
 * @description The input that will be added
 * @param {*} inputValue The value of the input to be added
 * @returns {void}
 */
function addNewInput(inputValue) {
    const invalidInput = $('.js-popular-article__input--input').next();
    const pattern = new RegExp($('.js-popular-article__input--input').attr('pattern'));
    if (inputValue.match(pattern)) {
        invalidInput.hide();
        const popularArticleContainer = $('.js-popular-article-table-body');
        const popularArticleInput = renderInput(inputValue);
        popularArticleContainer.append(popularArticleInput);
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
function handleAddPopularPost() {
    $('.js-add-popular-article').on('click', function () {
        let inputsValue = $('.js-popular-article__input--input');

        for (let i = 0; i < inputsValue.length; i += 1) {
            let isAdded = addNewInput(inputsValue[i].value);
            if (isAdded) {
                inputsValue[i].value = '';
            }
        }

        handlePopularArticleUpdate();
    });
}

/**
 * @description Parse inputs
 * @returns {void}
 */
function parseInputData() {
    const formInput = $('.js-popular-article__form--input');
    helper.parseInputData(formInput, false, addNewInput);
}

/**
 * @description Initialize
 * @returns {void}
 */
function init() {
    handleAddPopularPost();
    handleRemoveElement();
    parseInputData();
}

module.exports = {
    init: init
};
