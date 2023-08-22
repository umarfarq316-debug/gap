/**
 *  Property of OSF GLOBAL SERVICES INC. , an OSF Digital company. OSF remains the sole owner of all right, title and interest in the software. Do not copy, sell, reverse engineer or otherwise attempt to derive or obtain information about the functioning, manufacture or operation therein.
 */

'use strict';

var HashMap = require('dw/util/HashMap');
var File = require('dw/io/File');
var FileWriter = require('dw/io/FileWriter');
var Logger = require('dw/system/Logger');
var bloglinkLogger = Logger.getLogger('bloglink', 'bloglink');
var Calendar = require('dw/util/Calendar');
var StringUtils = require('dw/util/StringUtils');
var Resource = require('dw/web/Resource');
var XMLIndentingStreamWriter = require('dw/io/XMLIndentingStreamWriter');
var Site = require('dw/system/Site');
var ContentMgr = require('dw/content/ContentMgr');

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
    var url = normalizeServiceRequestURL(feedElementURL);
    var siteName = url.match(/(.*?):\/\/(.*?)\//)[2];
    return apiTemplate.replace('{siteName}', siteName);
}

/**
 * Function reads rss response feed file cleans it, writes in a separate file in preparation for feed parsing
 */
function parseAndCleanFile() {
    var FileReader = require('dw/io/FileReader');
    var separator = File.SEPARATOR;
    var inputFilePath = File.IMPEX + separator + 'src' + separator + 'blogLinkServiceResponse.txt';
    var inputFile = new File(inputFilePath);
    var inputFileReader = new FileReader(inputFile);

    var outputFilePath = File.IMPEX + separator + 'src' + separator + 'blogLinkServiceResponseParsed.txt';
    var outputFile = new File(outputFilePath);
    if (outputFile.exists()) {
        outputFile.remove();
    }
    var outputFileWriter = new FileWriter(outputFile, 'UTF-8');
    var trueVar = true;

    while (trueVar) {
        var xmlString = inputFileReader.readLine();
        if (xmlString == null) {
            break;
        }
        xmlString = xmlString.replace(/<title>/g, '<title><![CDATA[');
        xmlString = xmlString.replace(/<\/title>/g, ']]></title>');
        xmlString = xmlString.replace(/<pubDate>/g, '<pubDate><![CDATA[');
        xmlString = xmlString.replace(/<\/pubDate>/g, ']]></pubDate>');
        xmlString = xmlString.replace(/<link>/g, '<link><![CDATA[');
        xmlString = xmlString.replace(/<\/link>/g, ']]></link>');

        var regex = new RegExp('<!--*?.*-->', 'g');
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
    var utf8Overhead = function (str) {
        var s = str.length;
        for (var i = str.length - 1; i >= 0; i--) {
            var code = str.charCodeAt(i);
            if (code > 0x7f && code <= 0x7ff) {
                s++;
            } else if (code > 0x7ff && code <= 0xffff) {
                s += 2;
            }
            if (code >= 0xDC00 && code <= 0xDFFF) {
                i--;
            }
        }
        return s - 1;
    };

    var readUntil = function (data, offset, stopchr) { // NOSONAR
        var i = 2;
        var buf = [];
        var chr = data.slice(offset, offset + 1);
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
    var readChrs = function (data, offset, length) { // NOSONAR
        let i;
        var chr;
        var buf = [];
        var loopLength = length;
        for (i = 0; i < loopLength; i++) {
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
        var dtype;
        var dataoffset;
        var keyandchrs;
        var keys;
        var contig;
        var length;
        var array;
        var readdata;
        var readData;
        var ccount;
        var stringlength;
        var i;
        var key;
        var kprops;
        var kchrs;
        var vprops;
        var vchrs;
        var value;
        var chrs = 0;
        var offset = offsetInput;
        var typeconvert = function (x) {
            return x;
        };
        if (!offset) {
            offset = 0;
        }
        dtype = (data.slice(offset, offset + 1)).toLowerCase();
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
                for (i = 0; i < length; i++) {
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
                    for (i = 0; i < length; i++) {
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
 * This function retrieves all elements of a given type using the WordPress v2 api
 * @param {string} feedUrl - url for retrieving collection
 * @returns {Object[]} - Array if json objects returned by api
 */
function apiV2GetObjects(feedUrl) {
    var ArrayList = require('dw/util/ArrayList');
    var BlogLinkServices = require('*/cartridge/scripts/services/bloglinkServices');
    var objects = new ArrayList();
    var headers = [{
        name: 'Content-Type',
        value: 'application/json'
    }];
    var result = BlogLinkServices.wpServiceCall(feedUrl, headers, [], false);
    var message = '';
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
    if (result.error === 401) {
        message = Resource.msg('blog.import.checkfeedtype', 'bloglink', null) + '\n' + Resource.msgf('blog.error.blogdata', 'bloglink', null, result.errorMessage);
        bloglinkLogger.error(message);
        return objects.iterator();
    }
    var totalPages = 1;
    var responseHeadersKeys = result.object.responseHeaders.keySet().toArray();
    responseHeadersKeys.forEach(function (key) {
        if (key.toLowerCase() === 'x-wp-totalpages') {
            totalPages = result.object.responseHeaders[key][0];
        }
    });

    var tempObjects = JSON.parse(result.object.text);
    objects.add(tempObjects);
    if (totalPages > 1) {
        for (let pageIndex = 2; totalPages >= pageIndex; pageIndex++) {
            var parameters = [{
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
    var BlogLinkServices = require('*/cartridge/scripts/services/bloglinkServices');
    var feedUrl = normalizeServiceRequestURL(feedElement.url) + BlogLinkServices.constants.API_SUFIX_V2_CATEGORIES;
    var categoriesHashMap = new HashMap();
    var categories;
    var category;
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
    var BlogLinkServices = require('*/cartridge/scripts/services/bloglinkServices');
    var feedUrl = normalizeServiceRequestURL(feedElement.url) + BlogLinkServices.constants.API_SUFIX_V2_MEDIA;
    var mediasHashMap = new HashMap();
    var medias;
    var media;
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
    var BlogLinkServices = require('*/cartridge/scripts/services/bloglinkServices');
    var feedUrl = normalizeServiceRequestURL(feedElement.url) + BlogLinkServices.constants.API_SUFIX_V2_USERS;
    var usersHashMap = new HashMap();
    var users;
    var user;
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
    var BlogLinkServices = require('*/cartridge/scripts/services/bloglinkServices');
    var feedUrl = normalizeServiceRequestURL(feedElement.url) + BlogLinkServices.constants.API_SUFIX_V2_TAGS;
    var tagsHashMap = new HashMap();
    var tags;
    var tag;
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
    var ArrayList = require('dw/util/ArrayList');
    var BlogLinkServices = require('*/cartridge/scripts/services/bloglinkServices');
    var readyPosts = new ArrayList();
    var feedUrl = normalizeServiceRequestURL(feedElement.url) + BlogLinkServices.constants.API_SUFIX_V2_POSTS;
    var postObjects;
    try {
        postObjects = apiV2GetObjects(feedUrl);
    } catch (e) {
        feedUrl = constructWPComRequestURL(feedElement.url, BlogLinkServices.constants.API_COM_V2_POSTS);
        postObjects = apiV2GetObjects(feedUrl);
    }
    var catObjects = apiV2GetCategories(feedElement);
    var tagObjects = apiV2GetTags(feedElement);
    var userObjects = apiV2GetUsers(feedElement);
    var mediaObjects = apiV2GetMedias(feedElement);

    while (postObjects.hasNext()) {
        var postObject = postObjects.next();
        var post = {};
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
        var postMeta = {};
        var postProducts = postObject['post-meta-fields'].products;
        if (!empty(postProducts)) {
            postMeta.products = unserialize(postProducts);
        }
        post.postMeta = postMeta;
        for (let catindex = 0; catindex < postObject.categories.length; catindex++) {
            var catId = 'c' + postObject.categories[catindex];
            var category = catObjects.get(catId);
            if (!empty(category)) {
                post.categories.push(category);
            }
        }
        for (let tagIndex = 0; tagIndex < postObject.tags.length; tagIndex++) {
            var tagId = 't' + postObject.tags[tagIndex];
            var tag = tagObjects.get(tagId);
            if (!empty(tag)) {
                post.tags.push(tag);
            }
        }
        var userId = 'u' + postObject.author;
        var user = userObjects.get(userId);
        if (!empty(user)) {
            post.author = user;
        }
        var featureMediaId = 'm' + postObject.featured_media;
        var featureMedia = mediaObjects.get(featureMediaId);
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
    var BlogLinkServices = require('*/cartridge/scripts/services/bloglinkServices');
    var readyPosts = [];
    var feedUrl = normalizeServiceRequestURL(feedElement.url) + BlogLinkServices.constants.API_SUFIX_V1;
    var headers = [{
        name: 'Content-Type',
        value: 'application/json'
    }];
    var result = BlogLinkServices.wpServiceCall(feedUrl, headers, [], false);
    var finalJson = JSON.parse(result.object.text);
    if (finalJson.count_total > finalJson.count) {
        var parameters = [{
            name: 'count',
            value: finalJson.count_total
        }];
        result = BlogLinkServices.wpServiceCall(feedUrl, headers, parameters, false);
        finalJson = JSON.parse(result.object.text);
    }
    for (let index = 0; index < finalJson.posts.length; index++) {
        var post = finalJson.posts[index];
        var postMeta = {};
        var postProducts = post.custom_fields.products;
        if (!empty(postProducts)) {
            postMeta.products = unserialize(postProducts);
        }
        post.postMeta = postMeta;
        readyPosts.push(post);
    }

    return readyPosts;
}

/**
 * This retrives the posts from api and returns a array of post object to be used in the import
 * @param {BlogFeed} feedElement feedElement
 * @returns {Object[]} readyPosts
 */
function getApiPosts(feedElement) {
    var readyPosts = [];
    try {
        readyPosts = apiV1GetPosts(feedElement);
    } catch (e) {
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
    var BlogLinkServices = require('*/cartridge/scripts/services/bloglinkServices');
    var cleanTitle = title.toString().toLowerCase().replace(/ |&/g, '-');
    var headers = [{
        name: 'Content-Type',
        value: 'text/xml'
    }];
    var parameters = [{
        name: 'tag',
        value: encodeURIComponent(cleanTitle)
    },
    {
        name: 'withoutcomments',
        value: '1'
    }
    ];
    var result = BlogLinkServices.wpServiceCall(url, headers, parameters, false);
    if (empty(result) || (!empty(result.object) && result.object.statusCode !== 200) || !result.ok) {
        var serviceErrorMessage = empty(result) ? Resource.msg('blog.error.service.unavailable', 'bloglink', null) : result.errorMessage;
        var errorMessage = Resource.msgf('blog.error.getrss', 'bloglink', null, serviceErrorMessage);
        bloglinkLogger.error(errorMessage);
    } else {
        var message = result.object.text.toString();
        if (message.indexOf('<item>') !== -1) {
            if (message.indexOf('?p=' + articleID + '</guid>') !== -1) {
                return true;
            }
        }
    }
    return false;
}

/**
 * This function parses the rss response and outputs an array of post objects
 * @param {string} feedUrl - URL of the feed
 * @returns {Object[]} - array of post objects
 */
function rssParseResponse(feedUrl) {
    var FileReader = require('dw/io/FileReader');
    var XMLStreamReader = require('dw/io/XMLStreamReader');
    var XMLStreamConstants = require('dw/io/XMLStreamConstants');
    var BlogHelper = require('*/cartridge/scripts/helpers/blogLinkHelper');
    parseAndCleanFile();
    var separator = File.SEPARATOR;
    var outFilePath = File.IMPEX + separator + 'src' + separator + 'blogLinkServiceResponseParsed.txt';
    var xmlFile = new File(outFilePath);
    var xmlFileReader = new FileReader(xmlFile);
    var xmlReader = new XMLStreamReader(xmlFileReader);

    var readyPosts = [];
    var readyTag = [];
    var readyCategory = [];

    while (xmlReader.hasNext()) {
        if (xmlReader.next() === XMLStreamConstants.START_ELEMENT) {
            var localElementName = xmlReader.getLocalName();
            if (localElementName === 'item') {
                try {
                    var ContentObj = {};
                    var folders = [];
                    var categories = [];
                    var tags = [];

                    var itemObj = xmlReader.readXMLObject();
                    var title = itemObj.title.toString();
                    var description = itemObj.description.toString().replace(/&#8230;/g, '').replace(/[[\]']+/mgi, '');
                    var articleLink = decodeURIComponent(itemObj.link.toString());
                    var articleId = itemObj.guid.split('?p=')[1].toString();
                    var calendar = new Calendar(new Date(itemObj.pubDate.toString()));
                    var datePublished = StringUtils.formatCalendar(calendar, 'yyyy-MM-dd HH:mm:ss');
                    var content = itemObj.contentEncoded.toString();
                    var author = itemObj.dcCreator.toString();
                    var cats = itemObj.category;
                    var categoryTitle = '';
                    var isTag = false;
                    for (let catIndex = 0; catIndex < cats.length(); catIndex++) {
                        var cat = cats[catIndex];
                        categoryTitle = cat.toString();

                        if (readyTag.indexOf(categoryTitle) >= 0) {
                            tags.push({
                                title: categoryTitle
                            });
                            isTag = true;
                        } else if (readyCategory.indexOf(categoryTitle) >= 0) {
                            categories.push({
                                title: categoryTitle
                            });
                            isTag = false;
                        } else {
                            // check if category is in fact a tag
                            isTag = rssCheckIfTag(categoryTitle, articleId, feedUrl);
                            if (isTag) {
                                tags.push({
                                    title: categoryTitle
                                });
                            } else {
                                categories.push({
                                    title: categoryTitle
                                });
                            }
                        }

                        if (isTag) {
                            readyTag.push(categoryTitle);
                        } else {
                            readyCategory.push(categoryTitle);
                        }

                        // save category in folder array if it hasn't been stored already
                        if (!BlogHelper.checkInArray(categoryTitle, folders, 'title')) {
                            folders.push({
                                title: categoryTitle,
                                isTag: isTag
                            });
                        }
                    }
                    var source = itemObj.source.toString();
                    ContentObj.title = title;
                    ContentObj.content = content;
                    ContentObj.excerpt = description;
                    ContentObj.url = articleLink;
                    ContentObj.id = articleId;
                    ContentObj.date = datePublished;
                    ContentObj.categories = categories;
                    ContentObj.tags = tags;
                    ContentObj.author = {
                        name: author
                    };
                    ContentObj.folders = folders;
                    try {
                        var sourceObject = JSON.parse(source);
                        var postProducts = sourceObject.products;
                        var postMeta = {};
                        if (!empty(postProducts)) {
                            postMeta.products = unserialize(postProducts);
                        }
                        ContentObj.postMeta = postMeta;
                    } catch (e) {
                        ContentObj.postMeta = {};
                    }
                    readyPosts.push(ContentObj);
                } catch (e) {
                    var errorMessage = Resource.msgf('blog.error.getrss', 'bloglink', null, e.toString());
                    bloglinkLogger.error(errorMessage);
                }
            }
        }
    }
    xmlReader.close();
    return readyPosts;
}

/**
 * Function cleanes rss feed in preparation for parsing
 * @param {string} response response message
 * @returns {string} cleaned xml response
 */
function rssCleanResponse(response) {
    var message = response.object.text;
    // clean up the response
    message = message.toString().trim();
    message = message.replace(/<title>/g, '<title><![CDATA[');
    message = message.replace(/<\/title>/g, ']]></title>');
    message = message.replace(/<pubDate>/g, '<pubDate><![CDATA[');
    message = message.replace(/<\/pubDate>/g, ']]></pubDate>');
    message = message.replace(/<link>/g, '<link><![CDATA[');
    message = message.replace(/<\/link>/g, ']]></link>');

    var regex = new RegExp('<!--*?.*-->', 'g');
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
    var BlogLinkServices = require('*/cartridge/scripts/services/bloglinkServices');
    var readyPosts = [];
    var feedUrl = normalizeServiceRequestURL(feedElement.url) + BlogLinkServices.constants.RSS_SUFIX;
    var headers = [{
        name: 'Content-Type',
        value: 'text/xml'
    }];
    var result = BlogLinkServices.wpServiceCall(feedUrl, headers, []);
    var message = rssCleanResponse(result);
    readyPosts = rssParseResponse(message, feedUrl);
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
    if (populate === 'no') {
        xsw.writeEmptyElement('page-attributes');
    } else {
        var pageUrl = (isTag ? 'tags' : 'categories') + '/' + categoryName.toString().replace(' ', '-', 'g').toLowerCase();
        xsw.writeStartElement('page-attributes');
        xsw.writeStartElement('page-url');
        xsw.writeAttribute('xml:lang', 'x-default');
        xsw.writeCharacters(pageUrl);
        xsw.writeEndElement();
        xsw.writeEndElement();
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
    var BlogHelper = require('*/cartridge/scripts/helpers/blogLinkHelper');
    var archiveMenu = [];
    var onlineContent = BlogHelper.getWpContentAssets(true);
    var contentAsset = null;
    var year = null;
    var month = null;

    archiveMenu = {
        years: [],
        months: {}
    };

    // loop through all content assets and store the months and years in arrays
    for (let i = 0; i < onlineContent.length; i++) {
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
    for (let j = 0; j < archiveMenu.years.length; j++) {
        year = archiveMenu.years[j];
        archiveMenu.months[year].sort(BlogHelper.sortingFunction);

        for (let key = 0; key < archiveMenu.months[year].length; key++) {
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
    var categoriesSites = [];
    var subFolder = null;

    if (!empty(feedID)) {
        var parentFolder = ContentMgr.getFolder(feedID);
        var categories = [];

        if (!empty(parentFolder)) {
            for (let j = 0; j < parentFolder.onlineSubFolders.length; j++) {
                subFolder = parentFolder.onlineSubFolders[j];

                if (empty(subFolder.custom.isBlogLinkTag) || !subFolder.custom.isBlogLinkTag) {
                    var category = {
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
    var BlogHelper = require('*/cartridge/scripts/helpers/blogLinkHelper');
    if (cache.isCacheMenu) {
        xsw.writeStartElement('description');
        xsw.writeCharacters(JSON.stringify(getNewMainMenu(folderInfo.id)));
        xsw.writeEndElement();
    } else if (cache.isCacheArchive || folderInfo.id === BlogHelper.static.baseFolder) {
        var archiveMenu = JSON.stringify(getNewArchiveMenu());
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
 * @param {array} posts - posts from all feeds
 * @param {string} conditions.populateCategoryPageUrl - is url populated with tag/category
 * @param {boolean} conditions.isTag - is folder a tag
 * @param {boolean} conditions.lastFeedEXecution - determines if the last feed is processing
 */
function writeFolderInfo(xsw, folderInfo, conditions, posts) {
    var BlogHelper = require('*/cartridge/scripts/helpers/blogLinkHelper');
    var preferences = BlogHelper.getPreferenceSettings();
    var localFolderID = preferences.BlogLinkFolderId + '-' + preferences.BlogLinkLocalBlogName.toLowerCase();
    xsw.writeStartElement('folder');
    xsw.writeAttribute('folder-id', folderInfo.id);
    // folders body start
    xsw.writeStartElement('display-name');
    xsw.writeAttribute('xml:lang', 'x-default');
    xsw.writeCharacters(folderInfo.name);
    xsw.writeEndElement();

    writeMenuInformation(xsw, folderInfo, conditions, posts);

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
    var generatedContentId = defaultContentId;
    if (useTitleAsContentId && articleLink && articleLink.length > 0) {
        var articleLinkSeperated = articleLink.split('/');
        articleLinkSeperated.pop();
        generatedContentId = articleLinkSeperated.pop();
    }
    return generatedContentId;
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
    var iterationCountParam = iterationCount;
    if (!empty(linkOnwerElements)) {
        for (let i = 0; i < linkOnwerElements.length; i++) {
            var linkElement = linkOnwerElements[i];
            var title = linkElement.title.toString().toLowerCase();
            xsw.writeEmptyElement(iterationCountParam === 0 ? 'classification-link' : 'folder-link');
            xsw.writeAttribute('folder-id', feedName + folderTypeIdStringFragment + title);
            iterationCountParam++;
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
        var folderID = categories[0].title.toString().replace(' ', '-', 'g').toLowerCase();
        xsw.writeStartElement('page-url');
        xsw.writeAttribute('xml:lang', 'x-default');
        xsw.writeCharacters(folderID);
        xsw.writeEndElement();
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
    var BlogHelper = require('*/cartridge/scripts/helpers/blogLinkHelper');
    var preferences = Site.current.getPreferences().custom;
    var libFile = new File(postInfo.path);
    var writer = new FileWriter(libFile, 'UTF-8');
    var xsw = new XMLIndentingStreamWriter(writer);
    try {
        var folderID = preferences.BlogLinkFolderId;
        var populateCategoryPageUrl = preferences.BlogLinkPopulateCategoryPageUrl.value;
        var populateArticlePageUrl = preferences.BlogLinkPopulateArticlePageUrl.value;
        var importLibraryId = preferences.BlogLinkImportLibraryId;
        var urlDisplay = preferences.BlogLinkUrlDisplay.value;
        var readyTag = [];
        var readyCategory = [];
        var i;
        var post;
        var folderInfo = {};
        var folderInfoConditions = {};

        xsw.setIndent('    ');
        xsw.writeStartDocument();
        xsw.writeStartElement('library');
        xsw.writeNamespace('xmlns', 'http://www.demandware.com/xml/impex/library/2006-10-31');
        if (importLibraryId) {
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

        writeFolderInfo(xsw, folderInfo, folderInfoConditions, posts);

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
            writeFolderInfo(xsw, folderInfo, folderInfoConditions, posts);
            for (i = 0; i < posts.length; i++) {
                post = posts[i];
                if (!empty(post.categories)) {
                    for (let j = 0; j < post.categories.length; j++) {
                        var category = post.categories[j];
                        var categorySlug = category.title.toString().toLowerCase();
                        if (readyCategory.indexOf(categorySlug) === -1) {
                            readyCategory.push(categorySlug);
                            var categoryID = postInfo.lowerCaseFeedName + BlogHelper.static.folderTypeForCategory + categorySlug;
                            var categoryName = category.title.toString();
                            var categoryParent = folderID + '-' + postInfo.lowerCaseFeedName;

                            folderInfo = {
                                id: categoryID,
                                name: categoryName,
                                parent: categoryParent,
                                template: 'content/categoryLandingPage.isml',
                                isLocal: postInfo.isLocal,
                                IsImported: postInfo.IsImported
                            };
                            folderInfoConditions = {
                                populateCategoryPageUrl: populateCategoryPageUrl,
                                isTag: false
                            };
                            writeFolderInfo(xsw, folderInfo, folderInfoConditions);
                        }
                    }
                }
                if (!empty(post.tags)) {
                    for (let k = 0; k < post.tags.length; k++) {
                        var tag = post.tags[k];
                        var tagSlug = tag.title.toString().toLowerCase();
                        if (readyTag.indexOf(tagSlug) === -1) {
                            readyTag.push(tagSlug);
                            var tagID = postInfo.lowerCaseFeedName + BlogHelper.static.folderTypeForTag + tagSlug;
                            var tagParent = folderID + '-' + postInfo.lowerCaseFeedName;
                            var tagName = tag.title.toString();

                            folderInfo = {
                                id: tagID,
                                name: tagName,
                                parent: tagParent,
                                template: 'content/categoryLandingPage.isml',
                                isLocal: postInfo.isLocal,
                                IsImported: postInfo.IsImported
                            };
                            folderInfoConditions = {
                                populateCategoryPageUrl: populateCategoryPageUrl,
                                isTag: true
                            };
                            writeFolderInfo(xsw, folderInfo, folderInfoConditions);
                        }
                    }
                }
            }

            for (i = 0; i < posts.length; i++) {
                post = posts[i];
                var patternDate = 'yyyy-MM-dd HH:mm:ss';
                var calendar = new Calendar();
                calendar.parseByFormat(post.date.toString(), patternDate);
                var published = StringUtils.formatCalendar(calendar, 'yyyy-MM-dd\'T\'HH:mm:ss.SSS\'+0000\'');
                var publishedDate = calendar.time;
                var year = publishedDate.getFullYear().toString();
                var month = publishedDate.getMonth().toString();
                var milliseconds = publishedDate.getTime();
                var useTitle = useTitleAsArticleUrl(urlDisplay);
                var defaultContentId = 'blog-article-' + postInfo.lowerCaseFeedName + '-' + post.id;
                var contentId = generateContentId(useTitle, post.url, defaultContentId);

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
                    var postContent = post.content;
                    postContent = postContent.replace(/<script(.*?)\/script>/gmi, '');
                    var mediaLink = '';
                    var isMediaLinkVideo = false;
                    var iFramePos = postContent.indexOf('<iframe');
                    var searchableContent = '';
                    if (iFramePos > -1) {
                        searchableContent = postContent.substr(iFramePos);
                    } else {
                        searchableContent = postContent;
                    }

                    var srcPos = searchableContent.indexOf('src="');
                    var srcDelimiter = '"';
                    if (srcPos === -1) {
                        srcPos = searchableContent.indexOf('src=\'');
                        srcDelimiter = '\'';
                    }

                    if (srcPos > -1) {
                        var srcValuePos = srcPos + 5;

                        var substrFromImageSrc = searchableContent.substr(srcValuePos);
                        mediaLink = substrFromImageSrc.substr(0, substrFromImageSrc.indexOf(srcDelimiter));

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
                    var iteration = writeLinks(postInfo.lowerCaseFeedName, post.categories, 0, xsw, BlogHelper.static.folderTypeForCategory);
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
    var BlogHelper = require('*/cartridge/scripts/helpers/blogLinkHelper');
    var preferences = Site.current.getPreferences().custom;
    var libFile = new File(path);
    var writer = new FileWriter(libFile, 'UTF-8');
    var xsw = new XMLIndentingStreamWriter(writer);
    try {
        var importLibraryId = preferences.BlogLinkImportLibraryId;

        xsw.setIndent('    ');
        xsw.writeStartDocument();
        xsw.writeStartElement('library');
        xsw.writeNamespace('xmlns', 'http://www.demandware.com/xml/impex/library/2006-10-31');
        if (importLibraryId) {
            xsw.writeAttribute('library-id', importLibraryId);
        }

        var folderInfo = {
            id: BlogHelper.static.baseFolder,
            name: BlogHelper.static.baseFolder,
            parent: 'root',
            template: ''
        };
        var folderInfoConditions = {
            populateCategoryPageUrl: 'no',
            isTag: false
        };

        writeFolderInfo(xsw, folderInfo, folderInfoConditions, null);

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
    var BlogHelper = require('*/cartridge/scripts/helpers/blogLinkHelper');
    var preferences = Site.current.getPreferences().custom;
    var libFile = new File(path);
    var writer = new FileWriter(libFile, 'UTF-8');
    var xsw = new XMLIndentingStreamWriter(writer);
    var baseFolder = ContentMgr.getFolder(BlogHelper.static.baseFolder);
    var feedsFolders = baseFolder.ID ? baseFolder.subFolders.toArray() : [];

    try {
        var importLibraryId = preferences.BlogLinkImportLibraryId;

        xsw.setIndent('    ');
        xsw.writeStartDocument();
        xsw.writeStartElement('library');
        xsw.writeNamespace('xmlns', 'http://www.demandware.com/xml/impex/library/2006-10-31');
        if (importLibraryId) {
            xsw.writeAttribute('library-id', importLibraryId);
        }

        var folderInfo = {
            id: BlogHelper.static.baseFolder,
            name: BlogHelper.static.baseFolder,
            parent: 'root',
            template: ''
        };
        var folderInfoConditions = {
            populateCategoryPageUrl: 'no',
            isTag: false,
            isCacheArchive: true
        };

        writeFolderInfo(xsw, folderInfo, folderInfoConditions, null);

        if (feedsFolders.length) {
            for (let i = 0; i < feedsFolders.length; i++) {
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
                writeFolderInfo(xsw, folderInfo, folderInfoConditions, null);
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
