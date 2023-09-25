/**
 *  Property of OSF GLOBAL SERVICES INC. , an OSF Digital company. OSF remains the sole owner of all right, title and interest in the software. Do not copy, sell, reverse engineer or otherwise attempt to derive or obtain information about the functioning, manufacture or operation therein.
 */

import {
    Table,
    Dropdown,
    message,
    Popconfirm,
    Row,
    Card,
    Col,
    Button,
    Form,
    Input,
    Spin,
    Space,
    Select,
    Divider,
    Tree
} from 'antd';
import { useStoreState, useStoreActions } from 'easy-peasy';
import { useParams, useNavigate, Link } from 'react-router-dom';
import React, { useEffect, useState } from 'react';
import {
    getGlobalUrls, fetchRequest, getRequest, getGlobalResources, getGlobalSettings
} from '../helpers';
import style from './Categories.module.scss';
import Resource from '../helpers/resources';

/**
 * @component
 * @returns {ReactElement} Component for rendering Categories page
 */
function Categories() {
    const { id } = useParams();
    const { Button: DDButton } = Dropdown;
    const { Item } = Form;
    const { Option } = Select;
    const { DirectoryTree } = Tree;
    const api = getGlobalUrls();
    const navigate = useNavigate();
    const loadCategories = useStoreActions(actions => actions.categories.loadServerCategories);
    const deleteCategory = useStoreActions((actions) => actions.categories.remove);
    const updateCategory = useStoreActions((actions) => actions.categories.update);
    const addCategory = useStoreActions((actions) => actions.categories.add);
    const [searchQuery, setSearchQuery] = useState('');
    const [sortQuery, setSortQuery] = useState('date-recent');
    const getCategory = useStoreState((state) => state.categories.getById(id));
    const categories = useStoreState((state) => state.categories.getAll());
    const uncategorized = useStoreState((state) => state.categories.getUncategorized());
    const loadMore = useStoreState((state) =>state.categories.loadMore);
    const [locales, setLocales] = useState({ default: 'Default' });
    const globalSettings = getGlobalSettings();
    const pageSize = globalSettings.pageSizeCategory;

    const [folderLoadCount, setFolderLoadCount] = useState(pageSize);
    const [locale, setLocale] = useState('default');
    const [title, setTitle] = useState('');
    const [pdFolderId, setPdFolderId] = useState('');
    const [categoryId, setCategoryId] = useState('');
    const [categoryIdPrefix, setCategoryIdPrefix] = useState('');
    const [categoryName, setCategoryName] = useState('');
    const [description, setDescription] = useState('');
    const [keywords, setKeywords] = useState([]);
    const [loadingCategories, setLoadingCategories] = useState(false);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        setLoadingCategories(true);
        setLocales(getGlobalResources().locale);
        loadCategories({
            start: 1, size: pageSize, q: searchQuery, sort: sortQuery, count: folderLoadCount
        }).then(() => {
            setLoadingCategories(false);
        });
    }, [pageSize, searchQuery, sortQuery, folderLoadCount]);

    const rules = [
        {
            required: true,
            message: Resource.msg('required', 'form', null)
        },
        {
            pattern: /^[^<>/]*$/,
            message: Resource.msg('errorSpecialCharacters', 'global', null)
        },
        {
            pattern: /^(?!\d)[a-zA-Z0-9]*$/,
            message: Resource.msg('errorSpecialCharacters', 'global', null)
        }
    ];

    const [form] = Form.useForm();

    const setCategoryData = categoryData => {
        const localeData = locale.replace('_', '-');
        form.resetFields();
        form.setFieldValue(Resource.msg('namePDFolderId', 'form', null), categoryData.pdFolderId);
        form.setFieldValue(Resource.msg('labelTitle', 'form', null), categoryData.title[localeData]);
        form.setFieldValue(Resource.msg('labelName', 'form', null), categoryData.name[localeData]);
        form.setFieldValue(Resource.msg('labelDescription', 'form', null), categoryData.description[localeData]);
        form.setFieldValue(Resource.msg('labelKeywords', 'form', null), categoryData.keywords[localeData]);
        setCategoryId(id);
        setTitle(categoryData.title ? categoryData.title[localeData] : '');
        setCategoryName(categoryData.name ? categoryData.name[localeData] : '');
        setDescription(categoryData.description ? categoryData.description[localeData] : '');
        setPdFolderId(categoryData.pdFolderId);
        setKeywords(categoryData.keywords ? categoryData.keywords[localeData] : '');
    };

    const handleResetForm = () => {
        form.resetFields();
        setCategoryId('');
        setTitle('');
        setCategoryName('');
        setDescription('');
        setKeywords('');
        navigate('/categories', { replace: true });
    };

    useEffect(() => {
        if (id) {
            (async function () {
                setLoading(true);
                const loadedCategories = await getRequest(api?.getCategory, { id });
                const { success, data: categoryData } = loadedCategories;
                if (success) {
                    setCategoryData(categoryData);
                    setCategoryIdPrefix(categoryData.id.split('-c-')[0] + '-c-');
                    setLoading(false);
                } else {
                    navigate('/categories', { state: { refresh: true } });
                    setLoading(false);
                }
            }());
        } else {
            handleResetForm();
        }
    }, [id, locale]);

    const handleConfirmDeleteCategory = async (categId) => {
        setLoadingCategories(true);
        const res = await fetchRequest('DELETE', api?.deleteCategory, { id: categId });

        if (res.success) {
            setLoadingCategories(false);
            deleteCategory({ id: categId });
            message.success(Resource.msg('notificationDelete', 'categories', null));
            navigate('/categories', { replace: true });
        } else {
            message.error(res.message);
            setLoadingCategories(false);
        }
    };

    const renderDelete = (record) => ({
        items: [
            {
                key: '2',
                danger: true,
                label: (
                    <Popconfirm
                        title={Resource.msg('confirmationDelete', 'categories', null)}
                        onConfirm={() => handleConfirmDeleteCategory(record.id)}
                        okText={Resource.msg('ctaYes', 'global', null)}
                        placement='top'
                        cancelText={Resource.msg('ctaNo', 'global', null)}
                    >
                        <a href='#'>
                            {Resource.msg('ctaDelete', 'global', null)}
                        </a>
                    </Popconfirm>
                )
            }
        ]
    });

    const createTreeData = (entityStructure) => {
        const item = {
            title: entityStructure.id === 'uncategorized' ? 'uncategorized-articles' : entityStructure.id,
            selectable: false,
            key: entityStructure.key,
            children: []
        };

        if (entityStructure.articles) {
            const children = entityStructure.articles.map((value) => {
                return {
                    title: value.name,
                    key: value.id,
                    isLeaf: true
                };
            });
            item.children = children;
        }

        return [item];
    };

    const onSelectArticle = (keys, info) => {
        return navigate('/managearticle/' + info.node.key);
    };

    const tableColumns = [
        {
            title: Resource.msg('tableColumnId', 'categories', null),
            dataIndex: 'id',
            render: (_, record) => (
                <DirectoryTree
                    className={style.column_tree}
                    multiple
                    defaultExpandAll
                    onSelect={onSelectArticle}
                    treeData={createTreeData(record)}
                />
            )
        },
        {
            title: Resource.msg('tableColumnTitle', 'categories', null),
            dataIndex: 'title',
            render: (_, record) => (
                <Link className={style.table_columns} to={'/categories/' + record.id}>{record.title?.default}</Link>
            )
        },
        {
            title: Resource.msg('tableColumnArticleCount', 'categories', null),
            dataIndex: 'articleCount',
            align: 'center'
        },
        {
            title: Resource.msg('ctaActions', 'global', null),
            render: (_, record) => (
                <div style={{ display: record.id === 'uncategorized' ? 'none' : 'block' }}>
                    <DDButton menu={renderDelete(record)}>
                        <Link to={'/categories/' + record.id}>
                            {Resource.msg('ctaEdit', 'global', null)}
                        </Link>
                    </DDButton>
                </div>
            )
        }
    ];

    const handleLocaleChange = (selectedLocale) => {
        setLocale(selectedLocale);
    };

    const handleFormSubmit = async () => {
        setLoading(true);
        const localeData = locale.replace('_', '-');
        let data = {
            id: categoryId,
            name: {
                [localeData]: categoryName
            },
            title: {
                [localeData]: title
            },
            description: {
                [localeData]: description
            },
            keywords: {
                [localeData]: keywords
            },
            pdFolderId,
            locale: localeData
        };

        const handleUpdateCategory = async () => {
            let res;
            if (categoryId && id) {
                res = await fetchRequest('PUT', api?.updateCategory, { id: categoryId }, data, {});
                if (res.success) {
                    res.data.prevId = data.prevId;
                }
            } else {
                res = await fetchRequest('POST', api?.addCategory, { id: categoryId }, data, {});
                if (!res.success) {
                    message.error(Resource.msg('errorIdExists', 'articles', null));
                    setLoading(false);
                    return;
                }
            }

            if (res.success) {
                message.success(Resource.msg(id ? 'notificationUpdated' : 'notificationAdded', 'categories', null));
                setLoading(false);

                if (id) {
                    updateCategory(res.data);
                } else {
                    addCategory(res.data);
                    handleResetForm();
                }

                navigate('/categories', { state: { refresh: true } });
            } else if (res.message) {
                message.error(res.message);
                setLoading(false);
            }
        };

        if (id && id !== categoryId) {
            data.prevId = id;
        }

        await handleUpdateCategory();
    };

    const handleCategorySearch = value => {
        setSearchQuery(value);
    };

    const handleChangeCategory = e => {
        const value = e.target.value;
        if (!value) {
            setSearchQuery('');
        }
    };

    const handleSortCategory = value => {
        setSortQuery(value);
    };

    const handleKeywordsChange = e => {
        setKeywords(e.target.value);
    };

    const handleLoadMore = () => {
        setFolderLoadCount(folderLoadCount + pageSize);
    };

    const copyCategoryID = (cID) => {
        navigator.clipboard.writeText(cID);
        message.success(Resource.msg('idCopiedWithSuccess', 'global', null));
    };

    return (
        <>
            <Space direction="vertical" size="middle" className={style.cardSpace}>
                <Row align='middle' justify='space-between'>
                    <Col>
                        <Space size='large'>
                            {Resource.msg('sort', 'sorting', null)}
                            <Select
                                defaultValue={Resource.msg('recent', 'sorting', null)}
                                className={style.sort}
                                onChange={handleSortCategory}
                            >
                                <Option value="name-ascending">
                                    {Resource.msg('asc', 'sorting', null)}
                                </Option>
                                <Option value="name-descending">
                                    {Resource.msg('desc', 'sorting', null)}
                                </Option>
                                <Option value="date-recent">
                                    {Resource.msg('recent', 'sorting', null)}
                                </Option>
                            </Select>
                            <Divider type='vertical' />
                            <Input.Search
                                placeholder={Resource.msg('searchCategory', 'categories', null)}
                                allowClear
                                onSearch={handleCategorySearch}
                                onChange={handleChangeCategory}
                                className={style.search}
                            />
                        </Space>
                    </Col>
                </Row>
                <Row gutter={32}>
                    <Col className='gutter-row' span={16}>
                        <Space direction="vertical" size="middle" className={style.cardSpace}>
                            <Card className={style.cardBody}>
                                <Spin tip={Resource.msg('loading', 'global', null)} spinning={loadingCategories}>
                                    <Table
                                        columns={tableColumns}
                                        dataSource={categories.concat(uncategorized)}
                                        pagination={false}
                                        scroll={{ y: 400 }}
                                        rowClassName={(record) => (record.id === 'uncategorized' ? 'uncategorized-row' : 'category-row')}
                                    />
                                </Spin>
                            </Card>
                            <Row align="middle" justify="center">
                                <Col>
                                    {loadMore ? (
                                        <Button type="primary" onClick={handleLoadMore}>
                                            {Resource.msg('ctaLoadMore', 'global', null)}
                                        </Button>
                                    ) : null}
                                </Col>
                            </Row>
                        </Space>
                    </Col>
                    <Col className='gutter-row' span={8}>
                        <Spin tip={Resource.msg('loading', 'global', null)} spinning={loading}>
                            <Form
                                form={form}
                                layout='vertical'
                                onFinish={() => {
                                    handleFormSubmit();
                                }}
                            >
                                <Row gutter={32}>
                                    <Col span={24}>
                                        <Card>
                                            <strong className={style.form__title} >
                                                {Resource.msg(id ? 'pageTitleEdit' : 'pageTitleAdd', 'categories', null)}
                                            </strong>

                                            <Form.Item label={Resource.msg('labelLocale', 'form', null)}>
                                                <Select
                                                    defaultValue='default'
                                                    className={style.locale}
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

                                            {categoryId && <Item
                                                label={Resource.msg('labelId', 'form', null)}
                                                rules={[
                                                    {
                                                        required: true,
                                                        message: Resource.msg('required', 'form', null)
                                                    }
                                                ]}
                                            >
                                                <Space>
                                                    <Input
                                                        showCount
                                                        maxLength={100}
                                                        placeholder={Resource.msg('placeholderCategoryId', 'form', null)}
                                                        addonBefore={ categoryIdPrefix }
                                                        value={ categoryId.split('-c-')[1] }
                                                        onChange={e => setCategoryId(categoryIdPrefix + e.target.value)}
                                                    />
                                                    <Button type='primary' onClick={() => copyCategoryID(categoryId)}>
                                                        {Resource.msg('ctaCopy', 'global', null)}
                                                    </Button>
                                                </Space>
                                            </Item> }
                                            <Item
                                                label={Resource.msg('labelPDFolderId', 'form', null)}
                                                name={Resource.msg('namePDFolderId', 'form', null)}
                                            >
                                                <Input
                                                    placeholder={Resource.msg('placeholderPDFolderId', 'form', null)}
                                                    value={pdFolderId}
                                                    disabled
                                                />
                                            </Item>
                                            <Item
                                                label={Resource.msg('labelTitle', 'form', null)}
                                                name={Resource.msg('labelTitle', 'form', null)}
                                                rules={[rules[0], rules[1]]}
                                            >
                                                <Input
                                                    showCount
                                                    maxLength={100}
                                                    placeholder={Resource.msg('placeholderCategoryTitle', 'form', null)}
                                                    value={title}
                                                    onChange={(e) => setTitle(e.target.value)}
                                                />
                                            </Item>
                                            <Item
                                                label={Resource.msg('labelName', 'form', null)}
                                                name={Resource.msg('labelName', 'form', null)}
                                                rules={[rules[0], rules[1]]}
                                            >
                                                <Input
                                                    showCount
                                                    maxLength={100}
                                                    placeholder={Resource.msg('placeholderCategoryName', 'form', null)}
                                                    value={categoryName}
                                                    onChange={(e) => setCategoryName(e.target.value)}
                                                />
                                            </Item>
                                            <Item
                                                label={Resource.msg('labelDescription', 'form', null)}
                                                name={Resource.msg('labelDescription', 'form', null)}
                                                rules={[rules[0], rules[1]]}
                                            >
                                                <Input
                                                    showCount
                                                    maxLength={100}
                                                    placeholder={Resource.msg('placeholderCategoryDescription', 'form', null)}
                                                    value={description}
                                                    onChange={(e) => setDescription(e.target.value)}
                                                />
                                            </Item>

                                            <Divider />
                                            <Item
                                                label={Resource.msg('labelKeywords', 'form', null)}
                                                name={Resource.msg('labelKeywords', 'form', null)}
                                                rules={[rules[1]]}
                                            >
                                                <Input
                                                    value={keywords}
                                                    onChange={handleKeywordsChange}
                                                />
                                            </Item>

                                            <Row className={style.form__actions}>
                                                <Col span={8}>
                                                    {id && getCategory && (
                                                        <Button
                                                            className={style.form__reset}
                                                            type='link'
                                                            danger
                                                        >
                                                            <Link to={'/categories/'}>
                                                                {Resource.msg('ctaCancel', 'global', null)}
                                                            </Link>
                                                        </Button>
                                                    )}
                                                </Col>
                                                <Col span={8} offset={8}>
                                                    <Row justify='end' align='middle'>
                                                        <Button type='primary' htmlType='submit'>
                                                            {Resource.msg('ctaSave', 'global', null)}
                                                        </Button>
                                                    </Row>
                                                </Col>
                                            </Row>
                                        </Card>
                                    </Col>
                                </Row>
                            </Form>
                        </Spin>
                    </Col>
                </Row>
            </Space>
        </>
    );
}

export default Categories;
