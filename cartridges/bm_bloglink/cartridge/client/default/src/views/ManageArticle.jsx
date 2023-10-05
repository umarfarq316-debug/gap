/**
 *  Property of OSF GLOBAL SERVICES INC. , an OSF Digital company. OSF remains the sole owner of all right, title and interest in the software. Do not copy, sell, reverse engineer or otherwise attempt to derive or obtain information about the functioning, manufacture or operation therein.
 */

import {
    AutoComplete,
    Col,
    Row,
    Form,
    Input,
    Tag,
    Button,
    message,
    Collapse,
    Space,
    Card,
    Switch,
    Select,
    Checkbox,
    Empty,
    PageHeader,
    Spin,
    Drawer,
    Modal
} from 'antd';
import { EditOutlined, SearchOutlined } from '@ant-design/icons';
import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import WebBuilder, { editor, getContent } from '../components/WebBuilder.jsx';
import { useStoreActions, useStoreState } from 'easy-peasy';
import {
    getGlobalUrls, fetchRequest, getRequest, getGlobalResources
} from '../helpers';
import styles from './ManageArticle.module.scss';
import Resource from '../helpers/resources';
import FeaturedMedia from '../components/FeaturedMedia.jsx';

const { Panel } = Collapse;
const { Group } = Checkbox;
const { Option } = Select;

/**
 * @component
 * @returns {ReactElement} Component for rendering ManageArticles page
 */
function ManageArticle() {
    const api = getGlobalUrls();
    const { id } = useParams();
    const navigate = useNavigate();

    const loadTags = useStoreActions(actions => actions.tags.loadServerTags);
    const allTags = useStoreState(state => state.tags.getAll());
    const loadCategories = useStoreActions(actions => actions.categories.loadServerCategories);
    const allCategories = useStoreState(state => state.categories.getAll());
    const loadProducts = useStoreActions(state => state.articles.findProducts);
    const productOptions = useStoreState(state => state.articles.getProducts());
    const loadMedia = useStoreActions(actions => actions.media.loadServerMedia);
    const media = useStoreState((state) => state.media.getAll());

    const [serverArticleData, setServerArticleData] = useState();
    const [locales, setLocales] = useState({ default: 'Default' });
    const [article, setArticle] = useState({});
    const [content, setContent] = useState('');
    const [seoTitle, setSeoTitle] = useState('');
    const [online, setOnline] = useState(1);
    const [locale, setLocale] = useState('default');
    const [articleId, setArticleId] = useState('');
    const [pdPageId, setPDPageID] = useState('');
    const [articleName, setArticleName] = useState('');
    const [seoDescription, setSeoDescription] = useState('');
    const [seoExcerpt, setSeoExcerpt] = useState('');
    const [featuredMedia, setFeaturedMedia] = useState('');
    const [tags, setTags] = useState([]);
    const [keywords, setKeywords] = useState();
    const [loading, setLoading] = useState(false);
    const [productLoading, setProductLoading] = useState(false);
    const [categories, setCategories] = useState([]);
    const [openDrawer, setOpenDrawer] = useState(false);
    const [openDrawerConfirmation, setOpenDrawerConfirmation] = useState(false);
    const [openConfirmationModal, setOpenConfirmationModal] = useState(false);
    const [productSearchKey, setProductSearchKey] = useState('');
    const [shopThisStoryProducts, setShopThisStoryProducts] = useState([]);
    const [productSearchValue, setProductSearchValue] = useState('');
    const [validateName, setValidateName] = useState('warning');
    const [helpName, setHelpName] = useState(null);
    const [changeSEOTitle, setchangeSEOTitle] = useState(false);
    const [isConfirmationOpen, setIsConfirmationOpen] = useState(false);
    const [newLocale, setNewLocale] = useState();

    useEffect(() => {
        setLoading(true);
        setLocales(getGlobalResources().locale);
        Promise.all([
            loadCategories({
                start: 1, size: null, q: '', sort: 'date-recent'
            }),
            loadTags({
                start: 1, size: null, q: '', sort: 'date-recent'
            }),
            loadMedia()
        ]).then(()=> {
            setLoading(false);
        });
    }, []);

    useEffect(() => {
        setProductLoading(true);
        loadProducts({ key: productSearchKey })
            .then(() => setProductLoading(false));
    }, [productSearchKey]);

    const handleSuggestionClick = (value) => {
        const trimValue = value.trim();
        setProductSearchKey('');
        setProductSearchValue('');
        setShopThisStoryProducts(previousProducts => {
            return previousProducts.some(product => product.productid === trimValue) ? [...previousProducts] : [...previousProducts, { productid: trimValue }];
        });
    };

    const renderProductSuggetions = productOptions.length && productOptions.map(product => ({
        value: product.id,
        label: (
            <div onClick={() => handleSuggestionClick(product.ID)}>
                <img src={product.image} alt={product.name} width="100" className={styles.suggestions__image} />
                <h3 className={styles.suggestions__headline}> {product.name} </h3>
            </div>
        )
    }));

    const rules = [
        {
            required: true,
            message: Resource.msg('required', 'form', null)
        },
        {
            pattern: /^[^<>/]*$/,
            message: Resource.msg('errorSpecialCharacters', 'global', null)
        }
    ];

    const [form] = Form.useForm();

    const setArticleData = (articleData, isConfigSaved) => {
        const localeData = locale.replace('_', '-');
        form.resetFields();
        form.setFieldValue(Resource.msg('labelTitle', 'form', null), articleData.title[localeData]);
        form.setFieldValue(Resource.msg('labelName', 'form', null), articleData.name[localeData]);
        form.setFieldValue(Resource.msg('labelDescription', 'form', null), articleData.description[localeData]);
        form.setFieldValue(Resource.msg('labelExcerpt', 'form', null), articleData.excerpt[localeData]);
        form.setFieldValue(Resource.msg('labelKeywords', 'form', null), articleData.keywords[localeData]);
        setArticle(articleData);
        setContent(articleData.content ? articleData.content[localeData] : '');
        setPDPageID(articleData.pdPageId);
        setOnline(articleData.online);
        setFeaturedMedia(articleData.featuredMedia);
        setTags(articleData.tags);
        setKeywords(articleData.keywords ? articleData.keywords[localeData] : '');
        setCategories(articleData.categories);
        setSeoTitle(articleData.title ? articleData.title[localeData] : '');
        setSeoDescription(articleData.description ? articleData.description[localeData] : '');
        setSeoExcerpt(articleData.excerpt ? articleData.excerpt[localeData] : '');
        if (articleData.postMeta) {
            const postMetaParse = JSON.parse(articleData.postMeta);
            setShopThisStoryProducts(postMetaParse.products ? postMetaParse.products : []);
        }
        if (isConfigSaved) {
            setArticleName(articleData.name ? articleData.name[localeData] : '');
            editor.setComponents(articleData.content ? articleData.content[localeData]?.markup : '');
        }
    };

    useEffect(() => {
        if (id) {
            setLoading(true);
            (async () => {
                const loadedArticle = await getRequest(api?.showArticle, { id: id });
                const { success, data: articleData } = loadedArticle;
                if (success && articleData) {
                    setServerArticleData(articleData);
                    setArticleData(articleData, true);
                }
                setLoading(false);
            })();
            setArticleId(id);
        }
    }, [id, locale]);

    const handleFormSubmit = async () => {
        setLoading(true);
        const filteredCategories = categories.filter(category => category.remove !== true && !category.remove);
        const filteredTags = tags.filter(tag => tag.remove !== true && !tag.remove);

        const handleInvalidForm = () => {
            setOpenDrawer(true);
            message.error(Resource.msg('errorArticleNotAssigned', 'articles', null));
            setLoading(false);
        };

        const handleEmptyArticleName = () => {
            setValidateName('error');
            message.error(Resource.msg('errorNameMissing', 'articles', null));
            setLoading(false);
        };

        const handleUpdateArticle = async () => {
            const localeData = locale.replace('_', '-');
            const data = {
                id: articleId,
                title: {
                    [localeData]: seoTitle
                },
                name: {
                    [localeData]: articleName
                },
                description: {
                    [localeData]: seoDescription
                },
                excerpt: {
                    [localeData]: seoExcerpt
                },
                keywords: {
                    [localeData]: keywords
                },
                tags,
                featuredMedia,
                online: online,
                locale: localeData,
                postMeta: JSON.stringify({
                    products: shopThisStoryProducts
                }),
                content: {
                    [localeData]: {
                        _type: 'markup_text',
                        markup: getContent(editor),
                        source: getContent(editor)
                    }
                },
                category: categories,
                pdPageId: pdPageId
            };

            if (id && id !== articleId) {
                data.prevId = id;
            }

            let res;
            if (articleId && id) {
                res = await fetchRequest('PUT', api?.updateArticle, { id: articleId }, data, {});
            } else {
                res = await fetchRequest('POST', api?.addArticle, { id: articleId }, data, {});
                if (!res.success) {
                    message.error(Resource.msg('errorIdExists', 'articles', null));
                    setLoading(false);
                    setchangeSEOTitle(true);
                    return;
                }
            }

            if (res.success) {
                message.success(Resource.msg(id ? 'notificationUpdated' : 'notificationAdded', 'articles', null));
                navigate('/', { replace: true });
            } else if (res.message) {
                message.error(res.message);
            }
            setLoading(false);
        };

        if (((!filteredTags.length && !filteredCategories.length) || (filteredCategories.length && filteredCategories[0].id === 'uncategorized')) && (online === 1)) {
            handleInvalidForm();
        } else if (!(articleName ?? '').trim()) {
            handleEmptyArticleName();
        } else {
            await handleUpdateArticle();
        }
    };

    const handleLocaleChange = (selectedLocale, isMainSelect) => {
        const selectedLocaleData = selectedLocale.replace('_', '-');
        if (isMainSelect && serverArticleData && (((articleName !== serverArticleData.name[locale])) || ((getContent(editor) !== serverArticleData.content[locale]?.source)))) {
            if (!isConfirmationOpen) {
                setNewLocale(selectedLocaleData);
                setOpenDrawer(false);
                setOpenConfirmationModal(true);
            }
        } else {
            setLocale(selectedLocaleData);
        }
    };

    const filterFolders = (mainArr, secondaryArr) => {
        const arrAdd = mainArr.map(mainFolder => secondaryArr.some(secondaryFolder => mainFolder.id === secondaryFolder)
            ? mainFolder : { id: mainFolder.id, remove: true });
        const arrRemove = [];
        secondaryArr.forEach(secondaryFolder => {
            if (!arrAdd.some(mainFolder => secondaryFolder === mainFolder.id)) {
                arrRemove.push({ id: secondaryFolder, add: true });
            }
        });

        return [...arrAdd, ...arrRemove];
    };

    const handleTagsChange = (tagsArr) => {
        if (id) {
            const modifiedTags = filterFolders(serverArticleData.tags, tagsArr);
            setTags(modifiedTags);
        } else {
            setTags(tagsArr.map(tag => ({ id: tag })));
        }
    };

    const handleCategoryChange = (categoriesArr) => {
        if (id) {
            const modifiedCategories = filterFolders(serverArticleData.categories, categoriesArr);
            setCategories(modifiedCategories);
        } else {
            setCategories(categoriesArr.map(category => ({ id: category })));
        }
    };

    const handleOnlineChange = () => {
        setOnline(online === 1 ? 0 : 1);
    };

    const handleIdChange = e => {
        const { value } = e.target;
        setArticleId(value);
    };

    const handleArticleNameChange = e => {
        if (e.target.value.trim()) {
            setHelpName(null);
            setValidateName('success');
        } else {
            setValidateName('warning');
        }
        const { value } = e.target;
        setArticleName(value);
        if (changeSEOTitle) {
            setSeoTitle(value);
        }
    };

    const handleSeoDescriptionChange = e => {
        const { value } = e.target;
        setSeoDescription(value);
    };

    const handleSeoExcerptChange = e => {
        const { value } = e.target;
        setSeoExcerpt(value);
    };

    const handleShowDrawer = () => {
        setOpenDrawer(true);
    };

    const handleCloseDrawer = () => {
        setOpenDrawer(false);
        setOpenDrawerConfirmation(false);
        setOpenConfirmationModal(false);
        setArticleData(serverArticleData, false);
    };

    const handleCloseDrawerConfirmation = () => {
        setOpenDrawerConfirmation(true);
    };

    const handleCancelDrawerConfirmation = () => {
        setOpenDrawerConfirmation(false);
        setOpenConfirmationModal(false);
    };

    const handleCloseModal = () => {
        setOpenConfirmationModal(false);
        setLocale(newLocale);
    };

    const handleSaveDrawer = async () => {
        const filteredCategories = categories.filter(category => category.remove !== true && !category.remove);
        const filteredTags = tags.filter(tag => tag.remove !== true && !tag.remove);
        if ((!filteredTags.length && !filteredCategories.length) && (online === 1)) {
            setOpenDrawer(true);
            message.error(Resource.msg('errorArticleNotAssigned', 'articles', null));
            setLoading(false);
            return;
        }
        if (!articleName.trim()) {
            setOpenDrawer(false);
            setValidateName('error');
            message.error(Resource.msg('errorNameMissing', 'articles', null));
            setLoading(false);
            return;
        }
        if (id) {
            let response;
            const localeData = locale.replace('_', '-');
            const data = {
                id: articleId,
                title: {
                    [localeData]: seoTitle
                },
                name: {
                    [localeData]: articleName
                },
                description: {
                    [localeData]: seoDescription
                },
                excerpt: {
                    [localeData]: seoExcerpt
                },
                keywords: {
                    [localeData]: keywords
                },
                tags,
                featuredMedia,
                online: online,
                locale: localeData,
                postMeta: JSON.stringify({
                    products: shopThisStoryProducts
                }),
                content: {
                    [localeData]: {
                        _type: 'markup_text',
                        markup: getContent(editor),
                        source: getContent(editor)
                    }
                },
                category: categories,
                pdPageId: pdPageId
            };

            if (id && id !== articleId) {
                data.prevId = id;
            }

            response = await fetchRequest('PUT', api?.updateArticle, { id: articleId }, data, {});

            if (response.success) {
                message.success(Resource.msg('notificationSaveDrawer', 'articles', null));

                if (newLocale) {
                    setLocale(newLocale);
                    setNewLocale(null);
                }
                setLoading(false);
            } else if (response.message) {
                message.error(response.message);
                setLoading(false);
            }
            setLoading(false);

            setIsConfirmationOpen(false);
        }
        setOpenDrawer(false);
        setOpenConfirmationModal(false);
        setOpenDrawerConfirmation(false);
    };

    const handleKeywordsChange = (e) => {
        setKeywords(e.target.value);
    };

    const handleRemovePostProduct = productID => {
        setShopThisStoryProducts(previousProducts => {
            const mutatePrevProducts = previousProducts;
            const index = mutatePrevProducts.indexOf(productID);
            if (index !== -1) {
                mutatePrevProducts.splice(index, 1);
            }
            return mutatePrevProducts;
        });
    };

    const handleProductSearch = (searchText) => {
        setProductSearchKey(searchText);
    };

    const handleProductSearchChange = (data) => {
        setProductSearchValue(data);
    };

    const onFinishFailed = () => {
        message.error(Resource.msg('onFinishFailed', 'articles', null));
    };

    const copyArticleID = (aID) => {
        navigator.clipboard.writeText(aID);
        message.success(Resource.msg('idCopiedWithSuccess', 'global', null));
    };

    const handleSaveAsDraft = () => {
        if (seoTitle === '') {
            setSeoTitle(articleName);
        }
        setOnline(0);
    };

    const handlePublish = () => {
        if (seoTitle === '') {
            setSeoTitle(articleName);
        }
        setOnline(1);
    };
    return (
        <Spin tip={Resource.msg('loading', 'global', null)} spinning={loading}>
            <Form
                form={form}
                layout='vertical'
                onFinish={handleFormSubmit}
                onFinishFailed={onFinishFailed}
                className={styles.form}
            >
                <Row align='middle' justify='space-between'>
                    <Col>
                        <PageHeader
                            className={styles.header}
                            onBack={() => navigate('/', { replace: true })}
                            title={Resource.msg(article?.id ? 'pageTitleEdit' : 'pageTitleAdd', 'articles', null)}
                        />
                    </Col>
                    <Col>
                        <Space size="large">
                            <Button
                                type="primary"
                                onClick={handleShowDrawer}
                                icon={<EditOutlined />}
                            >
                                {Resource.msg('ctaArticleSettings', 'articles', null)}
                            </Button>
                        </Space>
                    </Col>
                </Row>
                <Row gutter={32}>
                    <Col span={24}>
                        <Card>
                            <Modal
                                title={Resource.msg('confirmationSaveTitle', 'articles', null)}
                                open={openDrawerConfirmation}
                                onCancel={handleCancelDrawerConfirmation}
                                footer={[
                                    <Button key="back" onClick={handleCloseDrawer}>
                                        {Resource.msg('ctaNo', 'global', null)}
                                    </Button>,
                                    <Button key="submit" type="primary" onClick={handleSaveDrawer}>
                                        {Resource.msg('ctaSave', 'global', null)}
                                    </Button>
                                ]}
                            >
                                <p>{Resource.msg('confirmationSaveDescription', 'articles', null)}</p>
                            </Modal>
                            <Form.Item label={Resource.msg('labelLocale', 'form', null)}>
                                <Select
                                    defaultValue='default'
                                    className={styles.locale}
                                    value={locale}
                                    onChange={(e) => handleLocaleChange(e, true)}
                                >
                                    {
                                        locales && Object.keys(locales).map(mapLocale => (
                                            <Option value={mapLocale} key={mapLocale} >
                                                {locales[mapLocale]}
                                            </Option>
                                        ))
                                    }
                                </Select>
                            </Form.Item>
                            <Form.Item label={Resource.msg('labelName', 'form', null)}
                                name={Resource.msg('labelName', 'form', null)}
                                required
                                hasFeedback
                                validateStatus={ validateName }
                                help={ helpName }
                                rules={[rules[1]]}
                            >
                                <Input
                                    placeholder={Resource.msg('placeholderArticleName', 'form', null)}
                                    value={articleName}
                                    onChange={handleArticleNameChange}
                                    showCount
                                    maxLength={250}
                                />
                            </Form.Item>
                            <Form.Item>
                                <span className={styles.content__title}>
                                    {Resource.msg('labelContent', 'form', null)}
                                </span>
                                <WebBuilder
                                    media={media}
                                    setLoading={setLoading}
                                    loadMedia={loadMedia}
                                    content={id ? content : ''}
                                />
                            </Form.Item>
                            <Row>
                                <Col span={8}>
                                    <Link to={'/'}>
                                        <Button className={styles.btn__cancel} type='link' danger>
                                            {Resource.msg('ctaCancel', 'global', null)}
                                        </Button>
                                    </Link>
                                </Col>
                                <Col span={16}>
                                    <Row justify='end' align='middle'>
                                        <Col>
                                            <Row justify='start' align='middle' className={styles.btn__draft}>
                                                <Button type='default' onClick={handleSaveAsDraft} htmlType='submit'>
                                                    {Resource.msg('ctaDraft', 'global', null)}
                                                </Button>
                                            </Row>
                                        </Col>
                                        <Col>
                                            <Row justify='end' align='middle'>
                                                <Button type='primary' onClick={handlePublish} htmlType='submit'>
                                                    {Resource.msg('ctaPublish', 'global', null)}
                                                </Button>
                                            </Row>
                                        </Col>
                                    </Row>
                                </Col>
                            </Row>
                        </Card>
                    </Col>
                    <Drawer
                        title={Resource.msg('drawerTitle', 'articles', null)}
                        width={500}
                        onClose={handleCloseDrawerConfirmation}
                        open={openDrawer}
                        placement="right"
                        bodyStyle={{
                            paddingBottom: 80
                        }}
                        extra={
                            <Space>
                                <Button onClick={handleSaveDrawer} type="primary">
                                    {Resource.msg('ctaSave', 'global', null)}
                                </Button>
                            </Space>
                        }
                    >
                        <Space direction='vertical' className={styles.space__vertical} >
                            <Card title={Resource.msg('ctaPublish', 'global', null)} type='inner'>
                                {id && <Form.Item label={Resource.msg('labelId', 'form', null)}>
                                    <Space>
                                        <Input
                                            className={styles.id}
                                            placeholder={Resource.msg('placeholderArticleId', 'form', null)}
                                            value={articleId}
                                            disabled
                                            onChange={handleIdChange}
                                        />
                                        <Button type='primary' onClick={() => copyArticleID(articleId)}>
                                            {Resource.msg('ctaCopy', 'global', null)}
                                        </Button>
                                    </Space>
                                </Form.Item>}
                                <Form.Item
                                    label={Resource.msg('labelPDPageID', 'form', null)}
                                >
                                    <Space>
                                        <Input
                                            className={styles.id}
                                            placeholder={Resource.msg('placeholderPDPageId', 'form', null)}
                                            value={pdPageId}
                                            disabled
                                        />
                                    </Space>
                                </Form.Item>
                                <Form.Item label={Resource.msg('labelOnline', 'form', null)}>
                                    <Switch
                                        checked={online}
                                        checkedChildren={Resource.msg('labelOnline', 'form', null)}
                                        unCheckedChildren={Resource.msg('labelOffline', 'form', null)}
                                        onChange={handleOnlineChange}
                                    />
                                </Form.Item>
                                <Form.Item label={Resource.msg('labelLocale', 'form', null)}>
                                    <Select
                                        defaultValue='default'
                                        className={styles.locale}
                                        value={locale}
                                        onChange={handleLocaleChange}
                                    >
                                        {
                                            locales && Object.keys(locales).map(mapLocale => (
                                                <Option value={mapLocale} key={mapLocale} >
                                                    {locales[mapLocale]}
                                                </Option>
                                            ))
                                        }
                                    </Select>
                                </Form.Item>
                            </Card>
                            <Collapse defaultActiveKey={['1']} expandIconPosition='end'>
                                <Panel header={Resource.msg('labelSeo', 'form', null)} key='1'>
                                    <Row gutter={16} className="form-item-seo">
                                        <Col span={24}>
                                            <Form.Item
                                                label={Resource.msg('labelTitle', 'form', null)}
                                                name={Resource.msg('labelTitle', 'form', null)}
                                                rules={[rules[1]]}
                                            >
                                                <Input
                                                    showCount
                                                    maxLength={100}
                                                    placeholder={Resource.msg('placeholderArticleTitle', 'form', null)}
                                                    value={seoTitle}
                                                    onChange={(e) => {
                                                        setSeoTitle(e.target.value);
                                                    }}
                                                />
                                            </Form.Item>
                                        </Col>
                                    </Row>
                                    <Row gutter={16} className="form-item-seo">
                                        <Col span={24}>
                                            <Form.Item
                                                label={Resource.msg('labelDescription', 'form', null)}
                                                name={Resource.msg('labelDescription', 'form', null)}
                                                rules={[rules[1]]}
                                            >
                                                <Input.TextArea
                                                    showCount
                                                    maxLength={250}
                                                    style={{
                                                        height: 120,
                                                        resize: 'none'
                                                    }}
                                                    rows={4}
                                                    placeholder={Resource.msg('placeholderArticleDescription', 'form', null)}
                                                    value={seoDescription}
                                                    onChange={handleSeoDescriptionChange}
                                                />
                                            </Form.Item>
                                        </Col>
                                    </Row>
                                    <Row gutter={16} className="form-item-seo">
                                        <Col span={24}>
                                            <Form.Item
                                                label={Resource.msg('labelExcerpt', 'form', null)}
                                                name={Resource.msg('labelExcerpt', 'form', null)}
                                                rules={[rules[1]]}
                                            >
                                                <Input.TextArea
                                                    showCount
                                                    maxLength={250}
                                                    style={{
                                                        height: 120,
                                                        resize: 'none'
                                                    }}
                                                    rows={4}
                                                    placeholder={Resource.msg('placeholderArticleExcerpt', 'form', null)}
                                                    value={seoExcerpt}
                                                    onChange={handleSeoExcerptChange}
                                                />
                                            </Form.Item>
                                        </Col>
                                    </Row>
                                </Panel>
                            </Collapse>
                            <Collapse expandIconPosition='end'>
                                <Panel header={Resource.msg('labelshopThis', 'form', null)} key='1'>
                                    <Spin tip={Resource.msg('loading', 'global', null)} spinning={productLoading} >
                                        <Row gutter={16}>
                                            <Col span={24}>
                                                <Form.Item className={styles.shopthis}>
                                                    <Space size='small' className='addproduct-shopthis'>
                                                        <AutoComplete
                                                            value={productSearchValue}
                                                            options={renderProductSuggetions}
                                                            onSearch={handleProductSearch}
                                                            onChange={handleProductSearchChange}
                                                            placeholder={Resource.msg('shopThisStoryPlaceholder', 'articles', null)}
                                                        >
                                                            <Input suffix={<SearchOutlined />}/>
                                                        </AutoComplete>
                                                        <span className='shop-this-story-help-text'>
                                                            {Resource.msg('shopThisStoryHelp', 'articles', null)}
                                                        </span>
                                                    </Space>
                                                    <Card size='small'>
                                                        <Space size='small' wrap>
                                                            {shopThisStoryProducts.length ? shopThisStoryProducts.map(product => (
                                                                <Tag closable key={product.productid} onClose={() => handleRemovePostProduct(product)}>
                                                                    { product.productid }
                                                                </Tag>
                                                            )) : Resource.msg('shopThisStoryProductDefaultText', 'articles', null)}
                                                        </Space>
                                                    </Card>
                                                </Form.Item>
                                            </Col>
                                        </Row>
                                    </Spin>
                                </Panel>
                            </Collapse>
                            <Collapse expandIconPosition='end'>
                                <Panel header={Resource.msg('labelFeaturedMedia', 'form', null)} key='1'>
                                    <Row gutter={16}>
                                        <Col span={24}>
                                            <Form.Item>
                                                <FeaturedMedia
                                                    api={api}
                                                    media={media}
                                                    loadMedia={loadMedia}
                                                    featuredMedia={featuredMedia}
                                                    setFeaturedMedia={setFeaturedMedia}
                                                />
                                            </Form.Item>
                                        </Col>
                                    </Row>
                                </Panel>
                            </Collapse>
                            <Collapse
                                expandIconPosition='end'
                                defaultActiveKey={'1'}
                            >
                                <Panel header={Resource.msg('labelCategory', 'form', null)} key='1'>
                                    <Row gutter={16}>
                                        <Col span={24}>
                                            {allCategories && allCategories.length > 0 ? (
                                                <Group
                                                    options={ allCategories.map(categoryObj => ({ label: categoryObj.name[locale?.replace('_', '-')] || categoryObj.name.default, value: categoryObj.id }))}
                                                    value={ categories.map(curCategory => (!curCategory.remove && curCategory.id)) }
                                                    onChange={ handleCategoryChange }/>
                                            ) : (
                                                <Empty />
                                            )}
                                        </Col>
                                    </Row>
                                </Panel>
                            </Collapse>
                            <Collapse
                                expandIconPosition='end'
                                defaultActiveKey={'1'}
                            >
                                <Panel header={Resource.msg('labelTags', 'form', null)} key='1'>
                                    <Row gutter={16}>
                                        <Col span={24}>
                                            {allTags && allTags.length > 0 ? (
                                                <Group
                                                    onChange={handleTagsChange}
                                                    options={ allTags.map(tagObj => ({ label: tagObj.name[locale?.replace('_', '-')] || tagObj.name.default, value: tagObj.id }))}
                                                    value={ tags.map(curTag => (!curTag.remove && curTag.id)) }
                                                />
                                            ) : (
                                                <Empty />
                                            )}
                                        </Col>
                                    </Row>
                                </Panel>
                            </Collapse>
                            <Collapse
                                expandIconPosition='end'
                                defaultActiveKey={keywords && keywords.length > 0 ? '1' : ''}
                            >
                                <Panel header={Resource.msg('labelKeywords', 'form', null)} key='1'>
                                    <Row gutter={16}>
                                        <Col span={24}>
                                            <Form.Item
                                                help={Resource.msg('keywordsHelp', 'articles', null)}
                                                name={Resource.msg('labelKeywords', 'form', null)}
                                                rules={[rules[1]]}
                                            >
                                                <Input.TextArea
                                                    value={keywords}
                                                    onChange={handleKeywordsChange}
                                                    autoSize={{ minRows: 3, maxRows: 5 }}
                                                />
                                            </Form.Item>
                                        </Col>
                                    </Row>
                                </Panel>
                            </Collapse>
                        </Space>
                    </Drawer>
                    <Modal
                        title={Resource.msg('confirmationSaveTitle', 'articles', null)}
                        open={openConfirmationModal}
                        onCancel={handleCancelDrawerConfirmation}
                        footer={[
                            <Button key="back" onClick={handleCloseModal}>
                                {Resource.msg('ctaNo', 'global', null)}
                            </Button>,
                            <Button key="submit" type="primary" onClick={handleSaveDrawer}>
                                {Resource.msg('ctaSave', 'global', null)}
                            </Button>
                        ]}
                    >
                        <p>{Resource.msg('confirmationSaveDescription', 'articles', null)}</p>
                    </Modal>
                </Row>
            </Form>
        </Spin>
    );
}

export default ManageArticle;
