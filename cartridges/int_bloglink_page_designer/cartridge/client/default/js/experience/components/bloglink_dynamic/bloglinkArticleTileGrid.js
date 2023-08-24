/**
 * Populates a given HTML template with data from an article object.
 * @function
 * @name getArticle
 * @param {HTMLElement} clone - The HTML template to populate with data.
 * @param {Object} article - The article object containing data to populate the template.
 * @returns {void}
 */
function getArticle(clone, article) {
    clone.querySelector('.article-tile-title').innerHTML = article.name;
    clone.querySelector('.article-tile-link').setAttribute('href', article.pageURL);
    clone.querySelector('.article-tile-link').setAttribute('title', article.name);
    clone.querySelector('.card-img-top').setAttribute('src', article.featuredMedia);
    clone.querySelector('.card-img-top').setAttribute('alt', article.name);
    const articlePublishDate = new Date(article.publishDate).toLocaleString('default', { month: 'long' }) + ' ' + new Date(article.publishDate).getDay() + ', ' + new Date(article.publishDate).getFullYear();
    clone.querySelector('.article-publish-date').innerHTML = articlePublishDate;
    if (clone.querySelector('.article-tile-read-more-url') != null) {
        clone.querySelector('.article-tile-read-more-url').setAttribute('href', article.pageURL);
        clone.querySelector('.article-tile-read-more-text').innerHTML = article.readMoreText;
        clone.querySelector('.article-tile-short-description').innerHTML = article.description;
        if (article.categories.length > 0) {
            let categoryFields = '';
            article.categories.forEach(category => {
                categoryFields +=
                        `<a href="${category.url}" title="${category.name}">
                            <span class="badge badge-primary">${category.name}</span>
                        </a>`;
            });
            clone.querySelector('.article-tile-categories').innerHTML = categoryFields;
        }
    }
}

/**
 * Updates the "Load More" button with the specified link and visibility.
 * @function
 * @name updateLoadMoreButton
 * @param {string} loadMoreLink - The URL to set as the "href" attribute of the button.
 * @param {boolean} loadMore - Whether or not to show the button.
 * @returns {void}
 */
function updateLoadMoreButton(loadMoreLink, loadMore) {
    const loadMoreButton = document.querySelector('#load-more');
    if (loadMoreButton) {
        loadMoreButton.setAttribute('href', loadMoreLink);
        if (!loadMore) {
            loadMoreButton.style.display = 'none';
        } else {
            loadMoreButton.style.display = 'block';
        }
    }
}

/**
* Asynchronously fetches data from a given href
* @param {string} href - the target href
* @returns {Promise<Object>} - the response data in JSON format
*/
async function getHref(href) {
    const response = await fetch(href);
    return await response.json();
}

/**
 * Adds event listener to the article sorting select element and updates the article list based on the selected sorting option.
 * @function
 * @name sortOptionsAddEventListeners
 * @returns {void}
 */
function sortOptionsAddEventListeners() {
    const sortOptionSelect = document.querySelector('.js-article-sorting');
    sortOptionSelect.addEventListener('change', (event) => {
        event.preventDefault();
        getHref(event.target.value)
            .then(responseJSON => {
                sortOptionSelect.parentElement.parentElement.querySelector('.articles-div').innerHTML = '';
                responseJSON.articles.forEach(article => {
                    const template = document.querySelector('#article-template');
                    const clone = template.content.cloneNode(true);
                    getArticle(clone, article);
                    sortOptionSelect.parentElement.parentElement.querySelector('.articles-div').appendChild(clone);
                });
                updateLoadMoreButton(responseJSON.loadMoreBtn.loadMoreLink, responseJSON.loadMoreBtn.loadMore);
            });
    });
}

window.addEventListener('load', () => {
    const loadMoreButton = document.querySelector('#load-more');
    if (loadMoreButton) {
        loadMoreButton.addEventListener('click', (event) => {
            event.preventDefault();
            getHref(event.target.getAttribute('href'))
                .then(responseJSON => {
                    responseJSON.articles.forEach(article => {
                        const template = document.querySelector('#article-template');
                        const clone = template.content.cloneNode(true);
                        getArticle(clone, article);
                        loadMoreButton.parentElement.parentElement.querySelector('.articles-div').appendChild(clone);
                    });
                    document.querySelector('.sortingRules').innerHTML = responseJSON.sortingOptionsHTML;
                    sortOptionsAddEventListeners();
                    updateLoadMoreButton(responseJSON.loadMoreBtn.loadMoreLink, responseJSON.loadMoreBtn.loadMore);
                });
        });
    }
    sortOptionsAddEventListeners();
});
