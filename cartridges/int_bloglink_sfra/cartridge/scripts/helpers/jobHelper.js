/**
 *  Property of OSF GLOBAL SERVICES INC. , an OSF Digital company. OSF remains the sole owner of all right, title and interest in the software. Do not copy, sell, reverse engineer or otherwise attempt to derive or obtain information about the functioning, manufacture or operation therein.
 */

'use strict';

const HashMap = require('dw/util/HashMap');
const File = require('dw/io/File');
const FileWriter = require('dw/io/FileWriter');
const Logger = require('dw/system/Logger');
const bloglinkLogger = Logger.getLogger('bloglink', 'bloglink');
const Calendar = require('dw/util/Calendar');
const StringUtils = require('dw/util/StringUtils');
const Resource = require('dw/web/Resource');
const XMLIndentingStreamWriter = require('dw/io/XMLIndentingStreamWriter');
const Site = require('dw/system/Site');
const ContentMgr = require('dw/content/ContentMgr');

/**
 * Normalize url for service call
 * @param {string} url - the url to be normalized
 * @returns {string} normalized url
 */
function normalizeServiceRequestURL(url) {
    return url + (url.lastIndexOf('/') !== url.length - 1 ? '/' : '');
}

/**
 * This method constructs the request URL for WordPress.com API
 * @param {string} feedElementURL - the url from BlogFeed
 * @param {string} apiTemplate - url template for WP public api
 * @returns {string} - the url for WP Public API
 */
function constructWPComRequestURL(feedElementURL, apiTemplate) {
    const url = normalizeServiceRequestURL(feedElementURL);
    const regex = /(.*?):\/\/(.*?)\//;
    const match = regex.exec(url);
    const siteName = match[2];
    return apiTemplate.replace('{siteName}', siteName);
}

/**
 * Function reads rss response feed file cleans it, writes in a separate file in preparation for feed parsing
 */
function parseAndCleanFile() {
    const FileReader = require('dw/io/FileReader');
    const separator = File.SEPARATOR;
    const inputFilePath = File.IMPEX + separator + 'src' + separator + 'blogLinkServiceResponse.txt';
    const inputFile = new File(inputFilePath);
    const inputFileReader = new FileReader(inputFile);

    const outputFilePath = File.IMPEX + separator + 'src' + separator + 'blogLinkServiceResponseParsed.txt';
    const outputFile = new File(outputFilePath);
    if (outputFile.exists()) {
        outputFile.remove();
    }
    const outputFileWriter = new FileWriter(outputFile, 'UTF-8');
    let xmlString = inputFileReader.readLine();

    while (xmlString !== null) {
        xmlString = xmlString.replace(/<title>/g, '<title><![CDATA[');
        xmlString = xmlString.replace(/<\/title>/g, ']]></title>');
        xmlString = xmlString.replace(/<pubDate>/g, '<pubDate><![CDATA[');
        xmlString = xmlString.replace(/<\/pubDate>/g, ']]></pubDate>');
        xmlString = xmlString.replace(/<link>/g, '<link><![CDATA[');
        xmlString = xmlString.replace(/<\/link>/g, ']]></link>');

        const regex = '/<[*]?.*?-->/g';
        xmlString = xmlString.replace(regex, '');

        // replacements for namespaced tags
        xmlString = xmlString.replace(/content:encoded/g, 'contentEncoded');
        xmlString = xmlString.replace(/dc:creator/g, 'dcCreator');
        xmlString = xmlString.replace(/media:content/g, 'mediaContent');
        xmlString = xmlString.replace(/media:title/g, 'mediaTitle');
        xmlString = xmlString.replace(/dc:userprofiles/g, 'dcUserprofiles');
        xmlString = xmlString.replace(/dc:profile/g, 'dcProfile');
        xmlString = xmlString.replace(/dc:name/g, 'dcName');
        xmlString = xmlString.replace(/dc:url/g, 'dcUrl');
        xmlString = xmlString.replace(/dc:picturebig/g, 'dcPicturebig');
        xmlString = xmlString.replace(/dc:picturesmall/g, 'dcPicturesmall');
        xmlString = xmlString.replace(/dc:descriptionshort/g, 'dcDescriptionshort');
        xmlString = xmlString.replace(/dc:descriptionfull/g, 'dcDescriptionfull');
        xmlString = xmlString.replace(/dc:categories/g, 'dcCategories');
        xmlString = xmlString.replace(/dc:category/g, 'dcCategory');
        xmlString = xmlString.replace(/dc:articleid/g, 'dcArticleid');
        outputFileWriter.writeLine(xmlString);

        xmlString = inputFileReader.readLine();
    }

    inputFileReader.close();
    outputFileWriter.close();
}

/**
 * This is a helper function which unserializes products from WP metadata serialized string
 * @param  {string} dataWP String of WP metadata
 * @return {Array} Array of unserialized product IDs
 */
function unserialize(dataWP) {
    const utf8Overhead = function (str) {
        let s = str.length;
        for (let i = str.length - 1; i >= 0; i -= 1) {
            let code = str.charCodeAt(i);
            if (code > 0x7f && code <= 0x7ff) {
                s += 1;
            } else if (code > 0x7ff && code <= 0xffff) {
                s += 2;
            }
            if (code >= 0xDC00 && code <= 0xDFFF) {
                i -= 1;
            }
        }
        return s - 1;
    };

    const readUntil = function (data, offset, stopchr) { // NOSONAR
        let i = 2;
        let buf = [];
        let chr = data.slice(offset, offset + 1);
        while (chr !== stopchr) {
            if ((i + offset) > data.length) {
                bloglinkLogger.error('Error', 'Invalid');
            }
            buf.push(chr);
            chr = data.slice(offset + (i - 1), offset + i);
            i += 1;
        }
        return [buf.length, buf.join('')];
    };
    const readChrs = function (data, offset, length) { // NOSONAR
        let i;
        let chr;
        let buf = [];
        let loopLength = length;
        for (i = 0; i < loopLength; i += 1) {
            chr = data.slice(offset + (i - 1), offset + i);
            buf.push(chr);
            loopLength -= utf8Overhead(chr);
        }
        return [buf.length, buf.join('')];
    };

    /**
     * Unserializer for WP data handling.
     *
     * @param {string} data provided data
     * @param {number} offsetInput required shifting amount
     * @return {string} Returns third element of array
     */
    function unserializer(data, offsetInput) { // NOSONAR
        let dataoffset;
        let keyandchrs;
        let keys;
        let contig;
        let length;
        let array;
        let readdata;
        let readData;
        let ccount;
        let stringlength;
        let i;
        let key;
        let kprops;
        let kchrs;
        let vprops;
        let vchrs;
        let value;
        let chrs = 0;
        let offset = offsetInput;
        let typeconvert = function (x) {
            return x;
        };
        if (!offset) {
            offset = 0;
        }
        const dtype = (data.slice(offset, offset + 1)).toLowerCase();
        dataoffset = offset + 2;
        switch (dtype) {
            case 'i':
                typeconvert = function (x) {
                    return parseInt(x, 10);
                };
                readData = readUntil(data, dataoffset, ';');
                chrs = readData[0];
                readdata = readData[1];
                dataoffset += chrs + 1;
                break;
            case 'b':
                typeconvert = function (x) {
                    return parseInt(x, 10) !== 0;
                };
                readData = readUntil(data, dataoffset, ';');
                chrs = readData[0];
                readdata = readData[1];
                dataoffset += chrs + 1;
                break;
            case 'd':
                typeconvert = function (x) {
                    return parseFloat(x);
                };
                readData = readUntil(data, dataoffset, ';');
                chrs = readData[0];
                readdata = readData[1];
                dataoffset += chrs + 1;
                break;
            case 'n':
                readdata = null;
                break;
            case 's':
                ccount = readUntil(data, dataoffset, ':');
                chrs = ccount[0];
                stringlength = ccount[1];
                dataoffset += chrs + 2;
                readData = readChrs(data, dataoffset + 1, parseInt(stringlength, 10));
                chrs = readData[0];
                readdata = readData[1];
                dataoffset += chrs + 2;
                if (chrs !== parseInt(stringlength, 10) && chrs !== readdata.length) {
                    bloglinkLogger.error('SyntaxError', 'String length mismatch');
                }
                break;
            case 'a':
                readdata = {};
                keyandchrs = readUntil(data, dataoffset, ':');
                chrs = keyandchrs[0];
                keys = keyandchrs[1];
                dataoffset += chrs + 2;
                length = parseInt(keys, 10);
                contig = true;
                for (i = 0; i < length; i += 1) {
                    kprops = unserializer(data, dataoffset);
                    kchrs = kprops[1];
                    key = kprops[2];
                    dataoffset += kchrs;
                    vprops = unserializer(data, dataoffset);
                    vchrs = vprops[1];
                    value = vprops[2];
                    dataoffset += vchrs;
                    if (key !== i) {
                        contig = false;
                    }
                    readdata[key] = value;
                }
                if (contig) {
                    array = new Array(length);
                    for (i = 0; i < length; i += 1) {
                        array[i] = readdata[i];
                    }
                    readdata = array;
                }
                dataoffset += 1;
                break;
            default:
                bloglinkLogger.error('SyntaxError', 'Unknown / Unhandled data type(s): ' + dtype);
                break;
        }
        return [dtype, dataoffset - offset, typeconvert(readdata)];
    }
    return unserializer((dataWP + ''), 0)[2];
}

/**
* Constructs an error message based on the feed URL and error message
* @param {string} feedUrl - the feed URL
* @param {string} errorMessage - the error message
* @returns {string} - the constructed error message
*/
function constructErrorMessage(feedUrl, errorMessage) {
    let message = Resource.msg('blog.import.notfound', 'bloglink', null) + '\n' + Resource.msg('blog.import.checkfeedtype', 'bloglink', null) + '\n';
    if (feedUrl.indexOf('/users') > -1) {
        message += Resource.msgf('blog.error.getusers', 'bloglink', null, feedUrl, errorMessage);
    } else if (feedUrl.indexOf('/media') > -1) {
        message += Resource.msgf('blog.error.getmedia', 'bloglink', null, feedUrl, errorMessage);
    } else if (feedUrl.indexOf('/tags') > -1) {
        message += Resource.msgf('blog.error.gettags', 'bloglink', null, feedUrl, errorMessage);
    } else {
        message += Resource.msgf('blog.error.getposts', 'bloglink', null, feedUrl, errorMessage);
    }
    return message;
}

/**
* Handles the not found error
* @param {Object} result - The result object
* @param {string} feedUrl - The feed URL
* @param {dw.util.Collection} objects - The objects collection
* @returns {dw.util.Iterator} - The statement iterator
*/
function handleNotFoundError(result, feedUrl, objects) {
    let statement = null;
    if (result.error === 404) {
        const message = constructErrorMessage(feedUrl, result.errorMessage);
        bloglinkLogger.error(message);
        statement = objects.iterator();
    }
    return statement;
}

/**
* Handles an unauthorized error
* @param {Object} result - the result object
* @param {string} message - the message to be logged
* @param {dw.util.Collection} objects - the collection of objects
* @returns {dw.util.Iterator} - the statement iterator
*/
function handleUnauthorizedError(result, message, objects) {
    let statement = null;
    if (result.error === 401) {
        message = Resource.msg('blog.import.checkfeedtype', 'bloglink', null) + '\n' + Resource.msgf('blog.error.blogdata', 'bloglink', null, result.errorMessage);
        bloglinkLogger.error(message);
        statement = objects.iterator();
    }
    return statement;
}

/**
 * This function retrieves all elements of a given type using the WordPress v2 api
 * @param {string} feedUrl - url for retrieving collection
 * @returns {Object[]} - Array if json objects returned by api
 */
function apiV2GetObjects(feedUrl) {
    const ArrayList = require('dw/util/ArrayList');
    const BlogLinkServices = require('*/cartridge/scripts/services/bloglinkServices');
    const objects = new ArrayList();
    const headers = [{
        name: 'Content-Type',
        value: 'application/json'
    }];
    let result = BlogLinkServices.wpServiceCall(feedUrl, headers, [], false);
    let message = '';
    if (result.error === 404) {
        message = Resource.msg('blog.import.notfound', 'bloglink', null) + '\n' + Resource.msg('blog.import.checkfeedtype', 'bloglink', null) + '\n';
        if (feedUrl.indexOf('/users') > -1) {
            message += Resource.msgf('blog.error.getusers', 'bloglink', null, feedUrl, result.errorMessage);
        } else if (feedUrl.indexOf('/media') > -1) {
            message += Resource.msgf('blog.error.getmedia', 'bloglink', null, feedUrl, result.errorMessage);
        } else if (feedUrl.indexOf('/tags') > -1) {
            message += Resource.msgf('blog.error.gettags', 'bloglink', null, feedUrl, result.errorMessage);
        } else {
            message += Resource.msgf('blog.error.getposts', 'bloglink', null, feedUrl, result.errorMessage);
        }
        bloglinkLogger.error(message);
        return objects.iterator();
    }
    handleNotFoundError(result, feedUrl, objects);
    handleUnauthorizedError(result, message, objects);
    let totalPages = 1;
    const responseHeadersKeys = result.object.responseHeaders.keySet().toArray();
    responseHeadersKeys.forEach(function (key) {
        if (key.toLowerCase() === 'x-wp-totalpages') {
            totalPages = result.object.responseHeaders[key][0];
        }
    });

    let tempObjects = JSON.parse(result.object.text);
    objects.add(tempObjects);
    if (totalPages > 1) {
        for (let pageIndex = 2; totalPages >= pageIndex; pageIndex += 1) {
            let parameters = [{
                name: 'page',
                value: pageIndex
            }];
            result = BlogLinkServices.wpServiceCall(feedUrl, headers, parameters, false);
            tempObjects = JSON.parse(result.object.text);
            objects.add(tempObjects);
        }
    }
    return objects.iterator();
}

/**
 * This function parses WordPress api V2 categories collection
 * @param {BlogFeed} feedElement feedElement
 * @returns {dw.util.HashMap.<string, BlogPostCategory>} HashMap of blog post category objects
 */
function apiV2GetCategories(feedElement) {
    const BlogLinkServices = require('*/cartridge/scripts/services/bloglinkServices');
    let feedUrl = normalizeServiceRequestURL(feedElement.url) + BlogLinkServices.constants.API_SUFIX_V2_CATEGORIES;
    let categoriesHashMap = new HashMap();
    let categories;
    let category;
    try {
        categories = apiV2GetObjects(feedUrl);
    } catch (e) {
        feedUrl = constructWPComRequestURL(feedElement.url, BlogLinkServices.constants.API_COM_V2_CATEGORIES);
        categories = apiV2GetObjects(feedUrl);
    }

    while (categories.hasNext()) {
        category = categories.next();
        categoriesHashMap.put('c' + category.id, {
            id: category.id,
            slug: category.slug,
            title: category.name
        });
    }

    return categoriesHashMap;
}

/**
 * This function parses WordPress api V2 media collection
 * @param {BlogFeed} feedElement feedElement
 * @returns {dw.util.HashMap.<string, BlogPostMedia>} HashMap of blog post media objects
 */
function apiV2GetMedias(feedElement) {
    const BlogLinkServices = require('*/cartridge/scripts/services/bloglinkServices');
    let feedUrl = normalizeServiceRequestURL(feedElement.url) + BlogLinkServices.constants.API_SUFIX_V2_MEDIA;
    let mediasHashMap = new HashMap();
    let medias;
    let media;
    try {
        medias = apiV2GetObjects(feedUrl);
    } catch (e) {
        feedUrl = constructWPComRequestURL(feedElement.url, BlogLinkServices.constants.API_COM_V2_MEDIA);
        medias = apiV2GetObjects(feedUrl);
    }

    while (medias.hasNext()) {
        media = medias.next();
        mediasHashMap.put('m' + media.id, {
            title: media.title.rendered,
            url: media.source_url
        });
    }

    return mediasHashMap;
}

/**
 * This function parses WordPress api V2 users collection
 * @param {BlogFeed} feedElement feedElement
 * @returns {dw.util.HashMap.<string, BlogUser>} HashMap of blog account objects
 */
function apiV2GetUsers(feedElement) {
    const BlogLinkServices = require('*/cartridge/scripts/services/bloglinkServices');
    let feedUrl = normalizeServiceRequestURL(feedElement.url) + BlogLinkServices.constants.API_SUFIX_V2_USERS;
    let usersHashMap = new HashMap();
    let users;
    let user;
    try {
        users = apiV2GetObjects(feedUrl);
    } catch (e) {
        feedUrl = constructWPComRequestURL(feedElement.url, BlogLinkServices.constants.API_COM_V2_USERS);
        users = apiV2GetObjects(feedUrl);
    }
    while (users.hasNext()) {
        user = users.next();
        usersHashMap.put('u' + user.id, {
            id: user.id,
            name: user.name
        });
    }

    return usersHashMap;
}

/**
 * This function parses WordPress api V2 tags collection
 * @param {BlogFeed} feedElement feedElement
 * @returns {dw.util.HashMap.<string, BlogPostTag>} HashMap of blog post tag objects
 */
function apiV2GetTags(feedElement) {
    const BlogLinkServices = require('*/cartridge/scripts/services/bloglinkServices');
    let feedUrl = normalizeServiceRequestURL(feedElement.url) + BlogLinkServices.constants.API_SUFIX_V2_TAGS;
    let tagsHashMap = new HashMap();
    let tags;
    let tag;
    try {
        tags = apiV2GetObjects(feedUrl);
    } catch (e) {
        feedUrl = constructWPComRequestURL(feedElement.url, BlogLinkServices.constants.API_COM_V2_TAGS);
        tags = apiV2GetObjects(feedUrl);
    }
    while (tags.hasNext()) {
        tag = tags.next();
        tagsHashMap.put('t' + tag.id, {
            id: tag.id,
            slug: tag.slug,
            title: tag.name
        });
    }

    return tagsHashMap;
}

/**
 * This function parses WordPress api V2 posts collection
 * @param {BlogFeed} feedElement feedElement
 * @returns {dw.util.ArrayList.<Object>} - Array of post objects
 */
function apiV2GetPosts(feedElement) {
    const ArrayList = require('dw/util/ArrayList');
    const BlogLinkServices = require('*/cartridge/scripts/services/bloglinkServices');
    let readyPosts = new ArrayList();
    let feedUrl = normalizeServiceRequestURL(feedElement.url) + BlogLinkServices.constants.API_SUFIX_V2_POSTS;
    let postObjects;
    try {
        postObjects = apiV2GetObjects(feedUrl);
    } catch (e) {
        feedUrl = constructWPComRequestURL(feedElement.url, BlogLinkServices.constants.API_COM_V2_POSTS);
        postObjects = apiV2GetObjects(feedUrl);
    }
    const catObjects = apiV2GetCategories(feedElement);
    const tagObjects = apiV2GetTags(feedElement);
    const userObjects = apiV2GetUsers(feedElement);
    const mediaObjects = apiV2GetMedias(feedElement);

    while (postObjects.hasNext()) {
        let postObject = postObjects.next();
        let post = {};
        post.attachments = new ArrayList();
        post.author = {};
        post.categories = new ArrayList();
        post.content = postObject.content.rendered;
        post.date = postObject.date.replace('T', ' ');
        post.excerpt = postObject.excerpt.rendered;
        post.id = postObject.id;
        post.tags = new ArrayList();
        post.title = postObject.title.rendered;
        post.url = postObject.link;
        let postMeta = {};
        let wpMeta = postObject['post-meta-fields'];
        if (!empty(wpMeta)) {
            let postProducts = wpMeta.products;
            if (!empty(postProducts)) {
                postMeta.products = unserialize(postProducts);
            }
        }

        post.postMeta = postMeta;
        for (let catindex = 0; catindex < postObject.categories.length; catindex += 1) {
            let catId = 'c' + postObject.categories[catindex];
            let category = catObjects.get(catId);
            if (!empty(category)) {
                post.categories.push(category);
            }
        }
        for (let tagIndex = 0; tagIndex < postObject.tags.length; tagIndex += 1) {
            let tagId = 't' + postObject.tags[tagIndex];
            let tag = tagObjects.get(tagId);
            if (!empty(tag)) {
                post.tags.push(tag);
            }
        }
        let userId = 'u' + postObject.author;
        let user = userObjects.get(userId);
        if (!empty(user)) {
            post.author = user;
        }
        let featureMediaId = 'm' + postObject.featured_media;
        let featureMedia = mediaObjects.get(featureMediaId);
        if (!empty(featureMedia)) {
            post.attachments.push(featureMedia);
        }

        readyPosts.push(post);
    }
    return readyPosts;
}

/**
 * This function retrives the posts information ussing the WordPress v1 api
 * @param {BlogFeed} feedElement feedElement
 * @returns {Object[]} - Array of post objects
 */
function apiV1GetPosts(feedElement) {
    const BlogLinkServices = require('*/cartridge/scripts/services/bloglinkServices');
    let readyPosts = [];
    const feedUrl = normalizeServiceRequestURL(feedElement.url) + BlogLinkServices.constants.API_SUFIX_V1;
    const headers = [{
        name: 'Content-Type',
        value: 'application/json'
    }];
    try {
        let result = BlogLinkServices.wpServiceCall(feedUrl, headers, [], false);
        let finalJson = JSON.parse(result.object.text);
        if (finalJson.count_total > finalJson.count) {
            let parameters = [{
                name: 'count',
                value: finalJson.count_total
            }];
            result = BlogLinkServices.wpServiceCall(feedUrl, headers, parameters, false);
            finalJson = JSON.parse(result.object.text);
        }
        for (let index = 0; index < finalJson.posts.length; index += 1) {
            let post = finalJson.posts[index];
            let postMeta = {};
            let postProducts = post.custom_fields.products;
            if (!empty(postProducts)) {
                postMeta.products = unserialize(postProducts);
            }
            post.postMeta = postMeta;
            readyPosts.push(post);
        }
    } catch (e) {
        const errorMessage = Resource.msgf('blog.error.getposts', 'bloglink', null, e.message);
        bloglinkLogger.error(errorMessage);
        throw errorMessage;
    }
    return readyPosts;
}

/**
 * This retrives the posts from api and returns a array of post object to be used in the import
 * @param {BlogFeed} feedElement feedElement
 * @returns {Object[]} readyPosts
 */
function getApiPosts(feedElement) {
    let readyPosts = [];
    try {
        bloglinkLogger.info(Resource.msg('info.getting.posts.using.api.v1', 'bloglink', null));
        readyPosts = apiV1GetPosts(feedElement);
    } catch (e) {
        bloglinkLogger.info(Resource.msg('info.getting.posts.using.api.v2', 'bloglink', null));
        readyPosts = apiV2GetPosts(feedElement);
    }
    return readyPosts;
}

/**
 * Verifies whether an article belongs in a category.
 * @param {string} title The name of the category.
 * @param {number} articleID The unique identifier of the article.
 * @param {string} url The URL of the feed element.
 * @return {boolean} Whether the article belongs to the category.
 */
function rssCheckIfTag(title, articleID, url) {
    const BlogLinkServices = require('*/cartridge/scripts/services/bloglinkServices');
    const cleanTitle = title.toString().toLowerCase().replace(/[ |&]/g, '-');
    const headers = [{
        name: 'Content-Type',
        value: 'text/xml'
    }];
    const parameters = [{
        name: 'tag',
        value: encodeURIComponent(cleanTitle)
    },
    {
        name: 'withoutcomments',
        value: '1'
    }
    ];
    const result = BlogLinkServices.wpServiceCall(url, headers, parameters, false);
    if (empty(result) || (!empty(result.object) && result.object.statusCode !== 200) || !result.ok) {
        const serviceErrorMessage = empty(result) ? Resource.msg('blog.error.service.unavailable', 'bloglink', null) : result.errorMessage;
        const errorMessage = Resource.msgf('blog.error.getrss', 'bloglink', null, serviceErrorMessage);
        bloglinkLogger.error(errorMessage);
    } else {
        const message = result.object.text.toString();
        if (message.indexOf('<item>') !== -1) {
            if (message.indexOf('?p=' + articleID + '</guid>') !== -1) {
                return true;
            }
        }
    }
    return false;
}

/**
* Parses the source object and sets the postMeta property of the ContentObj
* @param {string} source - the source string to be parsed
* @param {Object} ContentObj - the object to set the postMeta property
*/
function parseSourceObject(source, ContentObj) {
    try {
        const sourceObject = JSON.parse(source);
        const postProducts = sourceObject.products;
        const postMeta = {};
        if (!empty(postProducts)) {
            postMeta.products = unserialize(postProducts);
        }
        ContentObj.postMeta = postMeta;
    } catch (e) {
        ContentObj.postMeta = {};
    }
}

/**
* Parses an item object from an RSS feed
* @param {Object} itemObj - the item object from the RSS feed
* @param {string} feedUrl - the URL of the RSS feed
* @param {Array} readyTag - an array of tags already found in the feed
* @param {Array} readyCategory - an array of categories already found in the feed
* @returns {Object} ContentObj - an object containing the parsed content
*/
function parseItemObject(itemObj, feedUrl, readyTag, readyCategory) {
    const BlogHelper = require('*/cartridge/scripts/helpers/blogLinkHelper');
    const ContentObj = {};
    const folders = [];
    const categories = [];
    const tags = [];

    const title = itemObj.title.toString();
    const description = itemObj.description.toString().replace(/&#8230;/g, '').replace(/[[\]']+/mgi, '');
    const articleLink = decodeURIComponent(itemObj.link.toString());
    const articleId = itemObj.guid.split('?p=')[1].toString();
    const calendar = new Calendar(new Date(itemObj.pubDate.toString()));
    const datePublished = StringUtils.formatCalendar(calendar, 'yyyy-MM-dd HH:mm:ss');
    const content = itemObj.contentEncoded.toString();
    const author = itemObj.dcCreator.toString();
    const cats = itemObj.category;

    let categoryTitle = '';
    let isTag = false;

    for (let catIndex = 0; catIndex < cats.length(); catIndex += 1) {
        const cat = cats[catIndex];
        categoryTitle = cat.toString();

        if (readyTag.indexOf(categoryTitle) >= 0) {
            tags.push({ title: categoryTitle });
            isTag = true;
        } else if (readyCategory.indexOf(categoryTitle) >= 0) {
            categories.push({ title: categoryTitle });
            isTag = false;
        } else {
            isTag = rssCheckIfTag(categoryTitle, articleId, feedUrl);
            if (isTag) {
                tags.push({ title: categoryTitle });
            } else {
                categories.push({ title: categoryTitle });
            }
        }

        if (isTag) {
            readyTag.push(categoryTitle);
        } else {
            readyCategory.push(categoryTitle);
        }

        if (!BlogHelper.checkInArray(categoryTitle, folders, 'title')) {
            folders.push({ title: categoryTitle, isTag: isTag });
        }
    }

    const source = itemObj.source.toString();
    ContentObj.title = title;
    ContentObj.content = content;
    ContentObj.excerpt = description;
    ContentObj.url = articleLink;
    ContentObj.id = articleId;
    ContentObj.date = datePublished;
    ContentObj.categories = categories;
    ContentObj.tags = tags;
    ContentObj.author = { name: author };
    ContentObj.folders = folders;

    parseSourceObject(source, ContentObj);

    return ContentObj;
}

/**
* Parses the response from the blog link service
* @param {string} feedUrl - the URL of the feed
* @returns {Array} - an array of parsed posts, tags and categories
*/
function rssParseResponse(feedUrl) {
    try {
        const FileReader = require('dw/io/FileReader');
        const XMLStreamReader = require('dw/io/XMLStreamReader');
        const XMLStreamConstants = require('dw/io/XMLStreamConstants');
        parseAndCleanFile();
        const separator = File.SEPARATOR;
        const outFilePath = File.IMPEX + separator + 'src' + separator + 'blogLinkServiceResponseParsed.txt';
        const xmlFile = new File(outFilePath);
        const xmlFileReader = new FileReader(xmlFile);
        let xmlReader = new XMLStreamReader(xmlFileReader);

        let readyPosts = [];
        let readyTag = [];
        let readyCategory = [];

        while (xmlReader.hasNext()) {
            if (xmlReader.next() === XMLStreamConstants.START_ELEMENT) {
                let localElementName = xmlReader.getLocalName();
                if (localElementName === 'item') {
                    const itemObj = xmlReader.readXMLObject();
                    const contentObj = parseItemObject(itemObj, feedUrl, readyTag, readyCategory);
                    readyPosts.push(contentObj);
                }
            }
        }
        xmlReader.close();
        return readyPosts;
    } catch (e) {
        bloglinkLogger.error('Error in rssParseResponse at line {0}: {1}', e);
        return [];
    }
}

/**
 * Function cleanes rss feed in preparation for parsing
 * @param {string} response response message
 * @returns {string} cleaned xml response
 */
function rssCleanResponse(response) {
    let message = response.object.text;
    // clean up the response
    message = message.toString().trim();
    message = message.replace(/<title>/g, '<title><![CDATA[');
    message = message.replace(/<\/title>/g, ']]></title>');
    message = message.replace(/<pubDate>/g, '<pubDate><![CDATA[');
    message = message.replace(/<\/pubDate>/g, ']]></pubDate>');
    message = message.replace(/<link>/g, '<link><![CDATA[');
    message = message.replace(/<\/link>/g, ']]></link>');

    const regex = '/<[*]?.*?-->/g';
    message = message.replace(regex, '');

    // replacements for namespaced tags
    message = message.replace(/content:encoded/g, 'contentEncoded');
    message = message.replace(/dc:creator/g, 'dcCreator');
    message = message.replace(/media:content/g, 'mediaContent');
    message = message.replace(/media:title/g, 'mediaTitle');
    message = message.replace(/dc:userprofiles/g, 'dcUserprofiles');
    message = message.replace(/dc:profile/g, 'dcProfile');
    message = message.replace(/dc:name/g, 'dcName');
    message = message.replace(/dc:url/g, 'dcUrl');
    message = message.replace(/dc:picturebig/g, 'dcPicturebig');
    message = message.replace(/dc:picturesmall/g, 'dcPicturesmall');
    message = message.replace(/dc:descriptionshort/g, 'dcDescriptionshort');
    message = message.replace(/dc:descriptionfull/g, 'dcDescriptionfull');
    message = message.replace(/dc:categories/g, 'dcCategories');
    message = message.replace(/dc:category/g, 'dcCategory');
    message = message.replace(/dc:articleid/g, 'dcArticleid');

    return message;
}

/**
 * T
 * @param {Object} feedElement feed element
 * @returns {Object[]} readyPosts
 */
function getPostsRSS(feedElement) {
    let readyPosts = [];
    try {
        bloglinkLogger.info(Resource.msg('info.getting.posts.using.rss', 'bloglink', null));
        const BlogLinkServices = require('*/cartridge/scripts/services/bloglinkServices');
        const feedUrl = normalizeServiceRequestURL(feedElement.url) + BlogLinkServices.constants.RSS_SUFIX;
        const headers = [{
            name: 'Content-Type',
            value: 'text/xml'
        }];
        const result = BlogLinkServices.wpServiceCall(feedUrl, headers, []);
        const message = rssCleanResponse(result);
        readyPosts = rssParseResponse(message);
    } catch (error) {
        bloglinkLogger.error('Error in getPosts at line {0}: {1}', error);
    }
    return readyPosts;
}

/**
 * Writes page-attributes element for xml representation of WordPress category/tag
 * @param {string} populate custom preference value that determins if page-url will be populated
 * @param {dw.io.XMLIndentingStreamWriter} xsw The XML stream writer to write to.
 * @param {string} categoryName name of the category
 * @param {boolean} isTag tag or category
 */
function writePageAttributesForFolder(populate, xsw, categoryName, isTag) {
    try {
        if (populate === 'no') {
            xsw.writeEmptyElement('page-attributes');
        } else {
            const pageUrl = (isTag ? 'tags' : 'categories') + '/' + categoryName.toString().replace(' ', '-', 'g').toLowerCase();
            xsw.writeStartElement('page-attributes');
            xsw.writeStartElement('page-url');
            xsw.writeAttribute('xml:lang', 'x-default');
            xsw.writeCharacters(pageUrl);
            xsw.writeEndElement();
            xsw.writeEndElement();
        }
    } catch (e) {
        bloglinkLogger.error('Error in writePageAttributesForFolder at line {0}: {1}', e);
    }
}

/**
 * Helper function that writes Folder Refinement definitions to library import file
 * @param {XMLIndentingStreamWriter} xsw XSW writer
 */
function writeFolderRefinements(xsw) {
    xsw.writeStartElement('refinement-definitions');
    // Year Refinment
    xsw.writeStartElement('refinement-definition');
    xsw.writeAttribute('type', 'attribute');
    xsw.writeAttribute('bucket-type', 'none');
    xsw.writeAttribute('attribute-id', 'BlogLinkArticleDateYear');
    xsw.writeAttribute('system', 'false');
    xsw.writeStartElement('display-name');
    xsw.writeAttribute('xml:lang', 'x-default');
    xsw.writeCharacters('Year');
    xsw.writeEndElement();
    xsw.writeStartElement('sort-mode');
    xsw.writeCharacters('value-count');
    xsw.writeEndElement();
    xsw.writeStartElement('sort-direction');
    xsw.writeCharacters('descending');
    xsw.writeEndElement();
    xsw.writeStartElement('cutoff-threshold');
    xsw.writeCharacters('5');
    xsw.writeEndElement();
    xsw.writeEndElement();
    // Month Refinment
    xsw.writeStartElement('refinement-definition');
    xsw.writeAttribute('type', 'attribute');
    xsw.writeAttribute('bucket-type', 'none');
    xsw.writeAttribute('attribute-id', 'BlogLinkArticleDateMonth');
    xsw.writeAttribute('system', 'false');
    xsw.writeStartElement('display-name');
    xsw.writeAttribute('xml:lang', 'x-default');
    xsw.writeCharacters('Month');
    xsw.writeEndElement();
    xsw.writeStartElement('sort-mode');
    xsw.writeCharacters('value-count');
    xsw.writeEndElement();
    xsw.writeStartElement('sort-direction');
    xsw.writeCharacters('descending');
    xsw.writeEndElement();
    xsw.writeStartElement('cutoff-threshold');
    xsw.writeCharacters('5');
    xsw.writeEndElement();
    xsw.writeEndElement();
    // Locale Refinment
    xsw.writeStartElement('refinement-definition');
    xsw.writeAttribute('type', 'attribute');
    xsw.writeAttribute('bucket-type', 'none');
    xsw.writeAttribute('attribute-id', 'BlogLinkArticleLocale');
    xsw.writeAttribute('system', 'false');
    xsw.writeStartElement('display-name');
    xsw.writeAttribute('xml:lang', 'x-default');
    xsw.writeCharacters('Locale');
    xsw.writeEndElement();
    xsw.writeStartElement('sort-mode');
    xsw.writeCharacters('value-count');
    xsw.writeEndElement();
    xsw.writeStartElement('sort-direction');
    xsw.writeCharacters('descending');
    xsw.writeEndElement();
    xsw.writeStartElement('cutoff-threshold');
    xsw.writeCharacters('5');
    xsw.writeEndElement();
    xsw.writeEndElement();
    // Imported Refinment
    xsw.writeStartElement('refinement-definition');
    xsw.writeAttribute('type', 'attribute');
    xsw.writeAttribute('bucket-type', 'none');
    xsw.writeAttribute('attribute-id', 'BlogLinkIsImported');
    xsw.writeAttribute('system', 'false');
    xsw.writeStartElement('display-name');
    xsw.writeAttribute('xml:lang', 'x-default');
    xsw.writeCharacters('IsImported');
    xsw.writeEndElement();
    xsw.writeStartElement('sort-mode');
    xsw.writeCharacters('value-count');
    xsw.writeEndElement();
    xsw.writeStartElement('sort-direction');
    xsw.writeCharacters('descending');
    xsw.writeEndElement();
    xsw.writeStartElement('cutoff-threshold');
    xsw.writeCharacters('5');
    xsw.writeEndElement();
    xsw.writeEndElement();
    // Local Refinment
    xsw.writeStartElement('refinement-definition');
    xsw.writeAttribute('type', 'attribute');
    xsw.writeAttribute('bucket-type', 'none');
    xsw.writeAttribute('attribute-id', 'BlogLinkIsLocal');
    xsw.writeAttribute('system', 'false');
    xsw.writeStartElement('display-name');
    xsw.writeAttribute('xml:lang', 'x-default');
    xsw.writeCharacters('IsLocal');
    xsw.writeEndElement();
    xsw.writeStartElement('sort-mode');
    xsw.writeCharacters('value-count');
    xsw.writeEndElement();
    xsw.writeStartElement('sort-direction');
    xsw.writeCharacters('descending');
    xsw.writeEndElement();
    xsw.writeStartElement('cutoff-threshold');
    xsw.writeCharacters('5');
    xsw.writeEndElement();
    xsw.writeEndElement();
    // Online Refinment
    xsw.writeStartElement('refinement-definition');
    xsw.writeAttribute('type', 'attribute');
    xsw.writeAttribute('bucket-type', 'none');
    xsw.writeAttribute('attribute-id', 'BlogLinkPostOnline');
    xsw.writeAttribute('system', 'false');
    xsw.writeStartElement('display-name');
    xsw.writeAttribute('xml:lang', 'x-default');
    xsw.writeCharacters('IsOnline');
    xsw.writeEndElement();
    xsw.writeStartElement('sort-mode');
    xsw.writeCharacters('value-count');
    xsw.writeEndElement();
    xsw.writeStartElement('sort-direction');
    xsw.writeCharacters('descending');
    xsw.writeEndElement();
    xsw.writeStartElement('cutoff-threshold');
    xsw.writeCharacters('5');
    xsw.writeEndElement();
    xsw.writeEndElement();
    // Name refinement
    xsw.writeStartElement('refinement-definition');
    xsw.writeAttribute('type', 'attribute');
    xsw.writeAttribute('bucket-type', 'none');
    xsw.writeAttribute('attribute-id', 'name');
    xsw.writeAttribute('system', 'true');
    xsw.writeStartElement('display-name');
    xsw.writeAttribute('xml:lang', 'x-default');
    xsw.writeCharacters('Name');
    xsw.writeEndElement();
    xsw.writeStartElement('sort-mode');
    xsw.writeCharacters('value-name');
    xsw.writeEndElement();
    xsw.writeStartElement('sort-direction');
    xsw.writeCharacters('ascending');
    xsw.writeEndElement();
    xsw.writeStartElement('cutoff-threshold');
    xsw.writeCharacters('5');
    xsw.writeEndElement();
    xsw.writeEndElement();

    xsw.writeEndElement();
}

/**
 * Gets archive menu information
 * @return {Object} Object with archive years and months
 */
function getNewArchiveMenu() {
    const BlogHelper = require('*/cartridge/scripts/helpers/blogLinkHelper');
    let archiveMenu = [];
    const onlineContent = BlogHelper.getWpContentAssets(true);
    let contentAsset = null;
    let year = null;
    let month = null;

    archiveMenu = {
        years: [],
        months: {}
    };

    // loop through all content assets and store the months and years in arrays
    for (let i = 0; i < onlineContent.length; i += 1) {
        contentAsset = onlineContent[i];
        year = contentAsset.custom.BlogLinkArticleDateYear;
        month = parseInt(contentAsset.custom.BlogLinkArticleDateMonth, 10);

        if (archiveMenu.years.indexOf(year) === -1) {
            archiveMenu.years.push(year);
        }

        archiveMenu.months[year] = archiveMenu.months[year] || [];

        if (archiveMenu.months[year].indexOf(month) === -1) {
            archiveMenu.months[year].push(month);
        }
    }

    // sort the years in descending order
    archiveMenu.years.sort(BlogHelper.sortingFunction);

    // sort the months in descending order
    for (let j = 0; j < archiveMenu.years.length; j += 1) {
        year = archiveMenu.years[j];
        archiveMenu.months[year].sort(BlogHelper.sortingFunction);

        for (let key = 0; key < archiveMenu.months[year].length; key += 1) {
            archiveMenu.months[year][key] = BlogHelper.static.months[archiveMenu.months[year][key]];
        }
    }

    return archiveMenu;
}
/**
 * Gets archive menu information
 * @param {string} feedID feed folder id
 * @return {Object} Object with menu information
 */
function getNewMainMenu(feedID) {
    const categoriesSites = [];
    let subFolder = null;

    if (!empty(feedID)) {
        const parentFolder = ContentMgr.getFolder(feedID);
        let categories = [];

        if (!empty(parentFolder)) {
            for (let j = 0; j < parentFolder.onlineSubFolders.length; j += 1) {
                subFolder = parentFolder.onlineSubFolders[j];

                if (empty(subFolder.custom.isBlogLinkTag) || !subFolder.custom.isBlogLinkTag) {
                    let category = {
                        id: subFolder.ID,
                        displayName: subFolder.displayName
                    };
                    categories.push(category);
                }
            }

            categoriesSites.push({
                categories: categories,
                id: parentFolder.ID,
                name: parentFolder.displayName
            });
        }
    }
    return categoriesSites;
}

/**
 * Helper function that writes the folder element to the library import file
 * @param {XMLIndentingStreamWriter} xsw - XML Stream Writer Handler
 * @param {Object} folderInfo - folder infomation
 * @param {string} folderInfo.id - folder id
 * @param {string} folderInfo.name- folder display-name
 * @param {string} folderInfo.parent- folder parent id
 * @param {string} folderInfo.template- folder rendering template
 * @param {Object} cache - determines if write cache
 * @param {boolean} cache.menu - determines if write menu cache
 * @param {boolean} cache.feed - determines if write archive cache
 * @param {array} posts - posts from all feeds
 */
function writeMenuInformation(xsw, folderInfo, cache) {
    const BlogHelper = require('*/cartridge/scripts/helpers/blogLinkHelper');
    if (cache.isCacheMenu) {
        xsw.writeStartElement('description');
        xsw.writeCharacters(JSON.stringify(getNewMainMenu(folderInfo.id)));
        xsw.writeEndElement();
    } else if (cache.isCacheArchive || folderInfo.id === BlogHelper.static.baseFolder) {
        const archiveMenu = JSON.stringify(getNewArchiveMenu());
        xsw.writeStartElement('description');
        xsw.writeCharacters(archiveMenu);
        xsw.writeEndElement();
    }
}

/**
 * Helper function that writes the folder element to the library import file
 * @param {XMLIndentingStreamWriter} xsw - XML Stream Writer Handler
 * @param {Object} folderInfo - folder infomation
 * @param {string} folderInfo.id - folder id
 * @param {string} folderInfo.name- folder display-name
 * @param {string} folderInfo.parent- folder parent id
 * @param {string} folderInfo.template- folder rendering template
 * @param {Object} conditions - folder information conditions
 * @param {string} conditions.populateCategoryPageUrl - is url populated with tag/category
 * @param {boolean} conditions.isTag - is folder a tag
 * @param {boolean} conditions.lastFeedEXecution - determines if the last feed is processing
 */
function writeFolderInfo(xsw, folderInfo, conditions) {
    try {
        const BlogHelper = require('*/cartridge/scripts/helpers/blogLinkHelper');
        const preferences = BlogHelper.getPreferenceSettings();
        const localFolderID = preferences.BlogLinkFolderId + '-' + preferences.BlogLinkLocalBlogName.toLowerCase();
        xsw.writeStartElement('folder');
        xsw.writeAttribute('folder-id', folderInfo.id);
        // folders body start
        xsw.writeStartElement('display-name');
        xsw.writeAttribute('xml:lang', 'x-default');
        xsw.writeCharacters(folderInfo.name);
        xsw.writeEndElement();

        writeMenuInformation(xsw, folderInfo, conditions);

        xsw.writeStartElement('online-flag');
        xsw.writeCharacters('true');
        xsw.writeEndElement();
        if (folderInfo.template) {
            xsw.writeStartElement('template');
            xsw.writeCharacters(folderInfo.template);
            xsw.writeEndElement();
        }
        xsw.writeStartElement('parent');
        xsw.writeCharacters(folderInfo.parent);
        xsw.writeEndElement();
        writePageAttributesForFolder(conditions.populateCategoryPageUrl, xsw, folderInfo.name, conditions.isTag);
        if (folderInfo.id === BlogHelper.static.baseFolder) {
            writeFolderRefinements(xsw);
        }

        if (folderInfo.id !== BlogHelper.static.baseFolder && folderInfo.id !== localFolderID) {
        // custom attributes start
            xsw.writeStartElement('custom-attributes');
            if (conditions.isTag) {
                xsw.writeStartElement('custom-attribute');
                xsw.writeAttribute('attribute-id', 'isBlogLinkTag');
                xsw.writeAttribute('xml:lang', 'x-default');
                xsw.writeCharacters('true');
                xsw.writeEndElement();
            }

            xsw.writeStartElement('custom-attribute');
            xsw.writeAttribute('attribute-id', 'BlogLinkIsLocal');
            xsw.writeAttribute('xml:lang', 'x-default');
            xsw.writeCharacters(0);
            xsw.writeEndElement();

            xsw.writeStartElement('custom-attribute');
            xsw.writeAttribute('attribute-id', 'BlogLinkIsImported');
            xsw.writeCharacters(1);
            xsw.writeEndElement();

            // custom attributes end
            xsw.writeEndElement();
        }

        // folders body end
        xsw.writeEndElement();
    } catch (error) {
        bloglinkLogger.error('Error while writing folder info: ' + error);
    }
}

/**
 * Decides whether exact article title is going to be used as post url or not.
 * @param {string} BlogLinkUrlDisplay selection of the post URL display type.
 * @returns {boolean} BlogLinkUrlDisplay
 */
function useTitleAsArticleUrl(BlogLinkUrlDisplay) {
    return BlogLinkUrlDisplay === 'title';
}

/**
 * Generates content-id of the article. Content-Id value is shown while navigating through page contents.
 * @param {boolean} useTitleAsContentId the value is set according to the selection at WordPress Integration Settings
 * @param {string} articleLink post's article link
 * @param {string} defaultContentId default value of contentId
 * @returns {string} content asset id
 */
function generateContentId(useTitleAsContentId, articleLink, defaultContentId) {
    try {
        let generatedContentId = defaultContentId;
        if (useTitleAsContentId && articleLink && articleLink.length > 0) {
            const articleLinkSeperated = articleLink.split('/');
            articleLinkSeperated.pop();
            generatedContentId = articleLinkSeperated.pop();
        }
        return generatedContentId;
    } catch (error) {
        bloglinkLogger.error('Error while generating content id: ' + error);
        return defaultContentId;
    }
}

/**
 * Writes links for a xml representation of a WordPress post.
 * @param {string} feedName The name of the feed.
 * @param {BlogPostCategory[]|BlogPostTag[]} linkOnwerElements An array of objects with post link data.
 * @param {number} iterationCount An iteration counter for internal control.
 * @param {dw.io.XMLIndentingStreamWriter} xsw The XML stream writer to write to.
 * @param {string} folderTypeIdStringFragment The fragment added to the id of the folder to ensure that categories and tag with the same name in WordPress dont get merged into one in sfcc
 * @returns {number} iterationCountParam
 */
function writeLinks(feedName, linkOnwerElements, iterationCount, xsw, folderTypeIdStringFragment) {
    let iterationCountParam = iterationCount;
    if (!empty(linkOnwerElements)) {
        for (let i = 0; i < linkOnwerElements.length; i += 1) {
            let linkElement = linkOnwerElements[i];
            let title = linkElement.title.toString().toLowerCase();
            xsw.writeEmptyElement(iterationCountParam === 0 ? 'classification-link' : 'folder-link');
            xsw.writeAttribute('folder-id', feedName + folderTypeIdStringFragment + title);
            iterationCountParam += 1;
        }
    }

    return iterationCountParam;
}

/**
 * Writes page-url element for a xml representation of a WordPress post.
 * @param {string} populate custom preference value that determins if page-url will be populated
 * @param {dw.io.XMLIndentingStreamWriter} xsw The XML stream writer to write to.
 * @param {BlogPostCategory[]} categories An array of objects with post category data.
 */
function writePageUrlForArticle(populate, xsw, categories) {
    if (populate === 'no' || empty(categories)) {
        xsw.writeEmptyElement('page-url');
        xsw.writeAttribute('xml:lang', 'x-default');
    } else {
        const folderID = categories[0].title.toString().replace(' ', '-', 'g').toLowerCase();
        xsw.writeStartElement('page-url');
        xsw.writeAttribute('xml:lang', 'x-default');
        xsw.writeCharacters(folderID);
        xsw.writeEndElement();
    }
}

/**
* Process tags for a post
* @param {Object} post - post object
* @param {Object} postInfo - post info object
* @param {string} folderID - folder ID
* @param {boolean} populateCategoryPageUrl - whether to populate category page URL
* @param {Array} readyTag - array of ready tags
* @param {Object} xsw - XMLStreamWriter object
*/
function processTags(post, postInfo, folderID, populateCategoryPageUrl, readyTag, xsw) {
    try {
        const BlogHelper = require('*/cartridge/scripts/helpers/blogLinkHelper');
        if (!empty(post.tags)) {
            for (let k = 0; k < post.tags.length; k += 1) {
                const tag = post.tags[k];
                const tagSlug = tag.title.toString().toLowerCase();
                if (readyTag.indexOf(tagSlug) === -1) {
                    readyTag.push(tagSlug);
                    const tagID = postInfo.lowerCaseFeedName + BlogHelper.static.folderTypeForTag + tagSlug;
                    const tagParent = folderID + '-' + postInfo.lowerCaseFeedName;
                    const tagName = tag.title.toString();

                    const folderInfo = {
                        id: tagID,
                        name: tagName,
                        parent: tagParent,
                        template: 'content/categoryLandingPage.isml',
                        isLocal: postInfo.isLocal,
                        IsImported: postInfo.IsImported
                    };
                    const folderInfoConditions = {
                        populateCategoryPageUrl: populateCategoryPageUrl,
                        isTag: true
                    };
                    writeFolderInfo(xsw, folderInfo, folderInfoConditions);
                }
            }
        }
    } catch (error) {
        bloglinkLogger.error('Error while processing tags: ' + error);
    }
}

/**
* Processes posts and creates folders for categories and tags
* @param {Array} posts - array of posts
* @param {Object} postInfo - post info object
* @param {string} folderID - folder id
* @param {boolean} populateCategoryPageUrl - whether to populate category page url
* @param {Array} readyCategory - array of ready categories
* @param {Array} readyTag - array of ready tags
* @param {Object} xsw - xml stream writer
*/
function processPosts(posts, postInfo, folderID, populateCategoryPageUrl, readyCategory, readyTag, xsw) {
    try {
        const BlogHelper = require('*/cartridge/scripts/helpers/blogLinkHelper');
        for (let postsIndex = 0; postsIndex < posts.length; postsIndex += 1) {
            let post = posts[postsIndex];
            if (!empty(post.categories)) {
                for (let j = 0; j < post.categories.length; j += 1) {
                    let category = post.categories[j];
                    let categorySlug = category.title.toString().toLowerCase();
                    if (readyCategory.indexOf(categorySlug) === -1) {
                        readyCategory.push(categorySlug);
                        let categoryID = postInfo.lowerCaseFeedName + BlogHelper.static.folderTypeForCategory + categorySlug;
                        let categoryName = category.title.toString();
                        let categoryParent = folderID + '-' + postInfo.lowerCaseFeedName;

                        let folderInfo = {
                            id: categoryID,
                            name: categoryName,
                            parent: categoryParent,
                            template: 'content/categoryLandingPage.isml',
                            isLocal: postInfo.isLocal,
                            IsImported: postInfo.IsImported
                        };
                        let folderInfoConditions = {
                            populateCategoryPageUrl: populateCategoryPageUrl,
                            isTag: false
                        };
                        writeFolderInfo(xsw, folderInfo, folderInfoConditions);
                    }
                }
            }
            processTags(post, postInfo, folderID, populateCategoryPageUrl, readyTag, xsw);
        }
    } catch (error) {
        bloglinkLogger.error('Error in processPosts: ' + error);
    }
}

/**
 * Writes a file with an XML representation of WordPress posts.
 * @param {Object[]} posts An array of objects with WordPress posts data.
 * @param {Object} postInfo An array of objects with WordPress posts data.
 * @param {string} postInfo.path The path to write the file to.
 * @param {string} postInfo.locale Feed element locale
 * @param {string} postInfo.feedName The name of the feed associated with the posts.
 * @param {string} postInfo.lowerCaseFeedName the lowercased version of the feed name associated with the posts
 * @param {string} postInfo.lastFeedEXecution determines if the last feed is processing
 * @return {string} The name of the file that was written.
 */
function writePostXml(posts, postInfo) {
    const BlogHelper = require('*/cartridge/scripts/helpers/blogLinkHelper');
    const preferences = Site.current.getPreferences().custom;
    const libFile = new File(postInfo.path);
    const writer = new FileWriter(libFile, 'UTF-8');
    const xsw = new XMLIndentingStreamWriter(writer);
    try {
        const folderID = preferences.BlogLinkFolderId;
        const populateCategoryPageUrl = preferences.BlogLinkPopulateCategoryPageUrl.value;
        const populateArticlePageUrl = preferences.BlogLinkPopulateArticlePageUrl.value;

        const importLibraryId = BlogHelper.getLibraryId();
        const urlDisplay = preferences.BlogLinkUrlDisplay.value;
        const readyTag = [];
        const readyCategory = [];
        let i;
        let post;
        let folderInfo = {};
        let folderInfoConditions = {};

        xsw.setIndent('    ');
        xsw.writeStartDocument();
        xsw.writeStartElement('library');
        xsw.writeNamespace('xmlns', 'http://www.demandware.com/xml/impex/library/2006-10-31');
        if (importLibraryId !== Site.current.ID) {
            xsw.writeAttribute('library-id', importLibraryId);
        }

        folderInfo = {
            id: BlogHelper.static.baseFolder,
            name: BlogHelper.static.baseFolder,
            parent: 'root',
            template: ''
        };
        folderInfoConditions = {
            populateCategoryPageUrl: 'no',
            isTag: false
        };

        writeFolderInfo(xsw, folderInfo, folderInfoConditions);

        folderInfo = {
            id: folderID + '-' + postInfo.lowerCaseFeedName,
            name: postInfo.feedName,
            parent: BlogHelper.static.baseFolder,
            template: '',
            isLocal: postInfo.isLocal,
            IsImported: postInfo.IsImported
        };
        folderInfoConditions = {
            populateCategoryPageUrl: 'no',
            isTag: false
        };
        if (posts.length) {
            writeFolderInfo(xsw, folderInfo, folderInfoConditions);
            processPosts(posts, postInfo, folderID, populateCategoryPageUrl, readyCategory, readyTag, xsw);

            for (i = 0; i < posts.length; i += 1) {
                post = posts[i];
                let patternDate = 'yyyy-MM-dd HH:mm:ss';
                let calendar = new Calendar();
                calendar.parseByFormat(post.date.toString(), patternDate);
                let published = StringUtils.formatCalendar(calendar, 'yyyy-MM-dd\'T\'HH:mm:ss.SSS\'+0000\'');
                let publishedDate = calendar.time;
                let year = publishedDate.getFullYear().toString();
                let month = publishedDate.getMonth().toString();
                let milliseconds = publishedDate.getTime();
                let useTitle = useTitleAsArticleUrl(urlDisplay);
                let defaultContentId = 'blog-article-' + postInfo.lowerCaseFeedName + '-' + post.id;
                let contentId = generateContentId(useTitle, post.url, defaultContentId);

                post.excerpt = post.excerpt.replace(/<a(.*?)\/a>/mgi, '').replace(/<(.*?)>/mgi, '');

                xsw.writeStartElement('content');
                xsw.writeAttribute('content-id', contentId);
                xsw.writeStartElement('display-name');
                xsw.writeAttribute('xml:lang', 'x-default');
                xsw.writeCharacters(post.title);
                xsw.writeEndElement();
                xsw.writeStartElement('description');
                xsw.writeAttribute('xml:lang', 'x-default');
                xsw.writeCharacters(BlogHelper.sanitizeString(post.excerpt));
                xsw.writeEndElement();
                xsw.writeStartElement('online-flag');
                xsw.writeCharacters('true');
                xsw.writeEndElement();
                xsw.writeStartElement('searchable-flag');
                xsw.writeCharacters('true');
                xsw.writeEndElement();
                xsw.writeStartElement('template');
                xsw.writeCharacters('content/content/blogPageContent.isml');
                xsw.writeEndElement();
                xsw.writeStartElement('page-attributes');
                xsw.writeStartElement('page-title');
                xsw.writeAttribute('xml:lang', 'x-default');
                xsw.writeCharacters(post.title);
                xsw.writeEndElement();
                xsw.writeStartElement('page-description');
                xsw.writeAttribute('xml:lang', 'x-default');
                xsw.writeCharacters(BlogHelper.sanitizeString(post.excerpt));
                xsw.writeEndElement();
                xsw.writeStartElement('page-keywords');
                xsw.writeAttribute('xml:lang', 'x-default');
                xsw.writeCharacters(post.title);
                xsw.writeEndElement();
                writePageUrlForArticle(populateArticlePageUrl, xsw, post.categories);
                xsw.writeEndElement();
                xsw.writeStartElement('custom-attributes');
                xsw.writeStartElement('custom-attribute');
                xsw.writeAttribute('attribute-id', 'body');
                xsw.writeAttribute('xml:lang', 'x-default');
                xsw.writeCharacters(BlogHelper.sanitizeString(post.content));
                xsw.writeEndElement();
                xsw.writeStartElement('custom-attribute');
                xsw.writeAttribute('attribute-id', 'BlogLinkArticleLink');
                xsw.writeAttribute('xml:lang', 'x-default');
                xsw.writeCharacters(post.url);
                xsw.writeEndElement();
                if (!empty(post.postMeta)) {
                    xsw.writeStartElement('custom-attribute');
                    xsw.writeAttribute('attribute-id', 'BlogLinkPostMeta');
                    xsw.writeAttribute('xml:lang', 'x-default');
                    xsw.writeCharacters(JSON.stringify(post.postMeta));
                    xsw.writeEndElement();
                }
                // try to get the first image from attachments
                if (!empty(post.thumbnail)) {
                    xsw.writeStartElement('custom-attribute');
                    xsw.writeAttribute('attribute-id', 'BlogLinkArticleFeaturedMedia');
                    xsw.writeAttribute('xml:lang', 'x-default');
                    xsw.writeCharacters(post.thumbnail);
                    xsw.writeEndElement();

                    xsw.writeStartElement('custom-attribute');
                    xsw.writeAttribute('attribute-id', 'BlogLinkArticleFeaturedMediaIsVideo');
                    xsw.writeAttribute('xml:lang', 'x-default');
                    xsw.writeCharacters('false');
                    xsw.writeEndElement();
                } else if (!empty(post.attachments)) {
                    xsw.writeStartElement('custom-attribute');
                    xsw.writeAttribute('attribute-id', 'BlogLinkArticleFeaturedMedia');
                    xsw.writeAttribute('xml:lang', 'x-default');
                    xsw.writeCharacters(post.attachments[0].url);
                    xsw.writeEndElement();

                    xsw.writeStartElement('custom-attribute');
                    xsw.writeAttribute('attribute-id', 'BlogLinkArticleFeaturedMediaIsVideo');
                    xsw.writeAttribute('xml:lang', 'x-default');
                    xsw.writeCharacters('false');
                    xsw.writeEndElement();
                } else {
                    // try to check if there any video in the text
                    let postContent = post.content;
                    postContent = postContent.replace(/<script(.*?)\/script>/gmi, '');
                    let mediaLink = '';
                    let isMediaLinkVideo = false;
                    const iFramePos = postContent.indexOf('<iframe');
                    let searchableContent = '';
                    if (iFramePos > -1) {
                        searchableContent = postContent.substr(iFramePos);
                    } else {
                        searchableContent = postContent;
                    }

                    let srcPos = searchableContent.indexOf('src="');
                    let srcDelimiter = '"';
                    if (srcPos === -1) {
                        srcPos = searchableContent.indexOf('src=\'');
                        srcDelimiter = '\'';
                    }

                    if (srcPos > -1) {
                        const srcValuePos = srcPos + 5;

                        const substrFromImageSrc = searchableContent.substring(srcValuePos);
                        mediaLink = substrFromImageSrc.substring(0, substrFromImageSrc.indexOf(srcDelimiter));

                        if (iFramePos > -1) {
                            isMediaLinkVideo = true;
                        }
                    }
                    xsw.writeStartElement('custom-attribute');
                    xsw.writeAttribute('attribute-id', 'BlogLinkArticleFeaturedMedia');
                    xsw.writeAttribute('xml:lang', 'x-default');
                    xsw.writeCharacters(mediaLink);
                    xsw.writeEndElement();
                    xsw.writeStartElement('custom-attribute');
                    xsw.writeAttribute('attribute-id', 'BlogLinkArticleFeaturedMediaIsVideo');
                    xsw.writeAttribute('xml:lang', 'x-default');
                    xsw.writeCharacters(isMediaLinkVideo);
                    xsw.writeEndElement();
                }
                xsw.writeStartElement('custom-attribute');
                xsw.writeAttribute('attribute-id', 'BlogLinkArticleDate');
                xsw.writeAttribute('xml:lang', 'x-default');
                xsw.writeCharacters(published);
                xsw.writeEndElement();
                xsw.writeStartElement('custom-attribute');
                xsw.writeAttribute('attribute-id', 'BlogLinkArticleDateInMilliseconds');
                xsw.writeAttribute('xml:lang', 'x-default');
                xsw.writeCharacters(milliseconds);
                xsw.writeEndElement();
                xsw.writeStartElement('custom-attribute');
                xsw.writeAttribute('attribute-id', 'BlogLinkArticleDateYear');
                xsw.writeAttribute('xml:lang', 'x-default');
                xsw.writeCharacters(year);
                xsw.writeEndElement();
                xsw.writeStartElement('custom-attribute');
                xsw.writeAttribute('attribute-id', 'BlogLinkArticleDateMonth');
                xsw.writeAttribute('xml:lang', 'x-default');
                xsw.writeCharacters(month);
                xsw.writeEndElement();
                xsw.writeStartElement('custom-attribute');
                xsw.writeAttribute('attribute-id', 'BlogLinkArticleLocale');
                xsw.writeAttribute('xml:lang', 'x-default');
                xsw.writeCharacters(postInfo.locale);
                xsw.writeEndElement();
                xsw.writeStartElement('custom-attribute');
                xsw.writeAttribute('attribute-id', 'BlogLinkIsLocal');
                xsw.writeAttribute('xml:lang', 'x-default');
                xsw.writeCharacters(0);
                xsw.writeEndElement();
                xsw.writeStartElement('custom-attribute');
                xsw.writeAttribute('attribute-id', 'BlogLinkIsImported');
                xsw.writeAttribute('xml:lang', 'x-default');
                xsw.writeCharacters(1);
                xsw.writeEndElement();
                xsw.writeStartElement('custom-attribute');
                xsw.writeAttribute('attribute-id', 'BlogLinkPostOnline');
                xsw.writeAttribute('xml:lang', 'x-default');
                xsw.writeCharacters(1);
                xsw.writeEndElement();

                xsw.writeEndElement();
                if (!empty(post.categories) || !empty(post.tags)) {
                    xsw.writeStartElement('folder-links');
                    const iteration = writeLinks(postInfo.lowerCaseFeedName, post.categories, 0, xsw, BlogHelper.static.folderTypeForCategory);
                    writeLinks(postInfo.lowerCaseFeedName, post.tags, iteration, xsw, BlogHelper.static.folderTypeForTag);
                    xsw.writeEndElement();
                }
                xsw.writeEndElement();
            }
        }

        xsw.writeEndElement();
        xsw.writeEndDocument();
    } finally {
        xsw.close();
        writer.close();
    }

    return libFile.getName();
}

/**
 * Writes a file with an XML representation of WordPress posts.
 * @param {string} path The path to write the file to.
 * @return {string} The name of the file that was written.
 */
function writeBaseFolderXml(path) {
    const BlogHelper = require('*/cartridge/scripts/helpers/blogLinkHelper');
    const libFile = new File(path);
    const writer = new FileWriter(libFile, 'UTF-8');
    const xsw = new XMLIndentingStreamWriter(writer);
    try {
        const importLibraryId = BlogHelper.getLibraryId();

        xsw.setIndent('    ');
        xsw.writeStartDocument();
        xsw.writeStartElement('library');
        xsw.writeNamespace('xmlns', 'http://www.demandware.com/xml/impex/library/2006-10-31');
        if (importLibraryId !== Site.current.ID) {
            xsw.writeAttribute('library-id', importLibraryId);
        }

        const folderInfo = {
            id: BlogHelper.static.baseFolder,
            name: BlogHelper.static.baseFolder,
            parent: 'root',
            template: ''
        };
        const folderInfoConditions = {
            populateCategoryPageUrl: 'no',
            isTag: false
        };

        writeFolderInfo(xsw, folderInfo, folderInfoConditions);

        xsw.writeEndElement();
        xsw.writeEndDocument();
    } catch (e) {
        bloglinkLogger.error(e);
    } finally {
        xsw.close();
        writer.close();
    }

    return libFile.getName();
}

/**
 * Writes a file with an XML representation of WordPress posts.
 * @param {string} path The path to write the file to.
 * @param {boolean} isCacheArchive - determines if write menu cache
 * @param {boolean} isCacheMenu - determines if write archive cache
 * @return {string} The name of the file that was written.
 */
function writeFoldersWithCache(path) {
    const BlogHelper = require('*/cartridge/scripts/helpers/blogLinkHelper');
    const libFile = new File(path);
    const writer = new FileWriter(libFile, 'UTF-8');
    const xsw = new XMLIndentingStreamWriter(writer);
    const baseFolder = ContentMgr.getFolder(BlogHelper.static.baseFolder);
    const feedsFolders = baseFolder.ID ? baseFolder.subFolders.toArray() : [];

    try {
        const importLibraryId = BlogHelper.getLibraryId();

        xsw.setIndent('    ');
        xsw.writeStartDocument();
        xsw.writeStartElement('library');
        xsw.writeNamespace('xmlns', 'http://www.demandware.com/xml/impex/library/2006-10-31');
        if (importLibraryId !== Site.current.ID) {
            xsw.writeAttribute('library-id', importLibraryId);
        }

        let folderInfo = {
            id: BlogHelper.static.baseFolder,
            name: BlogHelper.static.baseFolder,
            parent: 'root',
            template: ''
        };
        let folderInfoConditions = {
            populateCategoryPageUrl: 'no',
            isTag: false,
            isCacheArchive: true
        };

        writeFolderInfo(xsw, folderInfo, folderInfoConditions);

        if (feedsFolders.length) {
            for (let i = 0; i < feedsFolders.length; i += 1) {
                folderInfo = {
                    id: feedsFolders[i].ID,
                    name: feedsFolders[i].displayName,
                    parent: BlogHelper.static.baseFolder,
                    template: ''
                };
                folderInfoConditions = {
                    populateCategoryPageUrl: 'no',
                    isTag: false,
                    isCacheMenu: true
                };
                writeFolderInfo(xsw, folderInfo, folderInfoConditions);
            }
        }

        xsw.writeEndElement();
        xsw.writeEndDocument();
    } catch (e) {
        bloglinkLogger.error(e);
    } finally {
        xsw.close();
        writer.close();
    }

    return libFile.getName();
}

module.exports = {
    getApiPosts: getApiPosts,
    getPostsRSS: getPostsRSS,
    writePostXml: writePostXml,
    writeBaseFolderXml: writeBaseFolderXml,
    writeFoldersWithCache: writeFoldersWithCache
};
