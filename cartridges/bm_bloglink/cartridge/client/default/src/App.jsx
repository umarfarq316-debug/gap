/**
 *  Property of OSF GLOBAL SERVICES INC. , an OSF Digital company. OSF remains the sole owner of all right, title and interest in the software. Do not copy, sell, reverse engineer or otherwise attempt to derive or obtain information about the functioning, manufacture or operation therein.
 */

import styles from './App.module.scss';
import {
    FileOutlined,
    FileAddOutlined,
    FileSearchOutlined,
    FolderOutlined,
    TagOutlined,
    PictureOutlined
} from '@ant-design/icons';
import { Layout, Menu, Row, Alert } from 'antd';
import { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { getGlobalSettings } from './helpers';
import logo from './static/logo.png';
import routes, { navigation } from './router';
import Resource from './helpers/resources';

/**
 * @function
 * @param {string} label - Text displayed for the link
 * @param {string} key - Unique identifier
 * @param {ReactElement} icon - Icon displayed for the link
 * @param {ReactElement} children - Nested element for the link
 * @returns {Object} Generate navigation menu
 */
function getItem(label, key, icon, children) {
    return {
        key,
        icon,
        children,
        label
    };
}


const App = () => {
    const globalSettings = getGlobalSettings();
    const localBlogName = globalSettings.localBlogName;
    const ocapiCmsSettings = globalSettings.ocapiCredentials;
    const { Content, Sider } = Layout;
    const [collapsed, setCollapsed] = useState(false);
    const [selectedKeys, setSelectedKeys] = useState([navigation?.allarticles?.id]);
    const [openKeys, setOpenKeys] = useState([navigation?.articles?.id]); // eslint-disable-line
    const location = useLocation();
    const [editArticle, setEditArticle] = useState();
    const items = [
        getItem(
            Resource.msg('articles', 'navigation', null),
            navigation?.articles?.id,
            <FileOutlined />,
            [
                getItem(
                    <Link to={navigation?.articles?.path}>
                        {Resource.msg('allArticles', 'navigation', null)}
                    </Link>,
                    navigation?.allarticles?.id,
                    <FileSearchOutlined />
                ),
                getItem(
                    <Link to={navigation?.managearticle?.path}>
                        {editArticle}
                    </Link>,
                    navigation?.managearticle?.id,
                    <FileAddOutlined />
                )
            ]
        ),
        getItem(
            <Link to={navigation?.categories?.path}>
                {Resource.msg('categories', 'navigation', null)}
            </Link>,
            navigation?.categories?.id,
            <FolderOutlined />
        ),
        getItem(
            <Link to={navigation?.tags?.path}>
                {Resource.msg('tags', 'navigation', null)}
            </Link>,
            navigation?.tags?.id,
            <TagOutlined />
        ),
        getItem(
            <Link to={navigation?.managemedia?.path}>
                {Resource.msg('manageMedia', 'navigation', null)}
            </Link>,
            navigation?.managemedia?.id,
            <PictureOutlined />
        )
    ];
    useEffect(() => {
        let splitLocation = location?.pathname.split('/');
        let activeNavigation =
            splitLocation && splitLocation[1]?.length
                ? navigation[splitLocation[1]]
                : navigation?.allarticles;
        let setEditArticleText =
            (splitLocation && splitLocation[2]?.length > 0)
                ? Resource.msg('editArticle', 'navigation', null)
                : Resource.msg('newArticle', 'navigation', null);
        setEditArticle(setEditArticleText);
        setSelectedKeys([activeNavigation?.id]);
    }, [location]);

    return (
        <Layout className={styles.layout}>
            <Sider collapsible collapsed={collapsed} onCollapse={(value) => setCollapsed(value)}>
                <figure className={styles.logo}>
                    <img
                        width="168"
                        src={logo}
                        alt={Resource.msg('logoAlt', 'global', null)}
                    />
                </figure>
                <Menu
                    theme="dark"
                    selectedKeys={selectedKeys}
                    defaultOpenKeys={openKeys}
                    defaultSelectedKeys={selectedKeys}
                    mode="inline"
                    items={items}
                />
            </Sider>
            <Layout>
                <Row>{localBlogName == null || ocapiCmsSettings === false ?
                    <Alert className={styles.warning}
                        message={Resource.msg('warningCms', 'global', null)}
                        description={Resource.msg('notificationCms', 'global', null)}
                        type="warning"
                        showIcon
                        closable /> : ''}
                </Row>
                <Content className={styles.content}>
                    <main className={styles.contentBackground}>
                        {routes}
                    </main>
                </Content>
            </Layout>
        </Layout>
    );
};

export default App;
