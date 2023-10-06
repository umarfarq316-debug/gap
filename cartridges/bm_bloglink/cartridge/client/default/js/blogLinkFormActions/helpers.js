'use strict';

/**
 *  Property of OSF GLOBAL SERVICES INC. , an OSF Digital company. OSF remains the sole owner of all right, title and interest in the software. Do not copy, sell, reverse engineer or otherwise attempt to derive or obtain information about the functioning, manufacture or operation therein.
 */

window.$ = window.jQuery;
/**
 * parse inputs
 * @param {*} formInput -input without JSON.parse
 * @param {*} isParse - input parse
 * @param {*} addNewInput - function for adding the input
 */
function parseInputData(formInput, isParse, addNewInput) {
    if (formInput.length) {
        try {
            let feedData = JSON.parse(formInput.val());

            if (typeof feedData === 'object') {
                let tempArray = [];
                feedData.each(function (value) {
                    tempArray.push(value);
                });
                feedData = tempArray;
            }

            for (let i = 0; i < feedData.length; i += 1) {
                let inputObj = isParse ? JSON.parse(feedData[i]) : feedData[i];
                addNewInput(inputObj);
            }
        } catch (e) {
            // intentionally left empty
        }
    }
}

/**
 * remove functionality handling
 * @param {*} removeBtn - the remove button
 * @param {*} rowQuery - row to be removed
 * @param {*} header - the table header
 * @param {*} updateFunction - function for update handling
 */
function handleRemoveElement(removeBtn, rowQuery, header, updateFunction) {
    removeBtn.on('click', function () {
        $(this).closest(rowQuery).remove();
        updateFunction();
        if ($(rowQuery).length === 0) {
            header.hide();
        }
    });
}

/**
     * Checks if the url is valid
     * @param {string} input - The value of the input to check
     * @param {string} pattern - The pattern to check against
     * @param {string} invalidInput - The hidden invalid input message
     * @returns {boolean} - True if the input is valid, false otherwise
     */
function checkIValidInput(input, pattern, invalidInput) {
    const valid = new RegExp(pattern).exec(input);
    if (valid) {
        invalidInput.hide();
    } else {
        invalidInput.show();
    }
    return valid;
}

module.exports = {
    parseInputData: parseInputData,
    handleRemoveElement: handleRemoveElement,
    checkIValidInput: checkIValidInput
};
