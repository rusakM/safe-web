import React, { useEffect, useRef, useState } from 'react';
import { useTranslate } from '@tolgee/react';

import PageContainer from '../../page-components/page-container/page-container';
import PrimaryContainer from '../../components/primary-container/primary-container';
import MaterialsCard from '../../components/materials-card/materials-card';

import { useDeviceType } from '../../helpers/responsiveContainers';

import commonStyles from "../../styles/common.module.scss";
import containersStyles from "../../styles/containers.module.scss";
import landingPageStyles from "../landing-page/landing-page.module.scss";
import styles from "./materials.module.scss";

import ImgTop from "../../assets/handbooks/teachers_page1.svg";
import FakeNews from '../../assets/courses/fake_news.svg';
import Cyberbullying from '../../assets/courses/cyberbullying.svg';
import InternetScam from '../../assets/courses/internet_scam.svg';
import OnlineThreats1 from '../../assets/courses/online_threats1.svg';
import OnlineThreats2 from '../../assets/courses/online_threats2.svg';
import WebSecurely from '../../assets/courses/web_securely.svg';
import HistoryCybersecurity from '../../assets/courses/history_cybersecurity.svg';
import { useDispatch, useSelector } from 'react-redux';
import { selectMaterials } from '../../redux/materials/materials.selectors';
import { fetchMaterialsStart } from '../../redux/materials/materials.actions';
import type { IMaterial } from '../../types/material';
import { downloadFile } from '../../helpers/events.functions';
import { getMaterialUrl } from '../../helpers/materials.functions';
import { Flipbook } from '../../page-components/flipbook/flipbook';

type TMaterial = { img: string; name: string; materialNumber: number };
const materials: TMaterial[] = [
	{
		img: FakeNews,
		name: "fake-news",
		materialNumber: 1,
	},
	{
		img: Cyberbullying,
		name: "cyberbullying",
		materialNumber: 2,
	},
	{
		img: InternetScam,
		name: "internet-scam",
		materialNumber: 3,
	},
	{
		img: OnlineThreats1,
		name: "online-threats1",
		materialNumber: 4,
	},
	{
		img: OnlineThreats2,
		name: "online-threats2",
		materialNumber: 5,
	},
	{
		img: WebSecurely,
		name: "web-securely",
		materialNumber: 6,
	},
	{
		img: HistoryCybersecurity,
		name: "history-cybersecurity",
		materialNumber: 7,
	}
];

const Materials: React.FC = () => {
	const { t } = useTranslate();
	const { isMobile } = useDeviceType();
	const dispatch = useDispatch();
	const materialsFiles = useSelector(selectMaterials);
	const [materialsViewerVisible, setMaterialsViewerVisible] = useState<boolean>(false);
	const [currentVisibleMaterial, setCurrentVisibleMaterial] = useState<IMaterial | null>(null);

	const isMaterialsFetching = useRef(false);

	useEffect(() => {
		if (materialsFiles?.length || isMaterialsFetching.current) return;

		isMaterialsFetching.current = true;
		dispatch(fetchMaterialsStart());
	}, [materialsFiles]);

	const closeFlipbook = () => {
		setCurrentVisibleMaterial(null);
		setMaterialsViewerVisible(false);
	}
 
	return (
		<PageContainer>
			<PrimaryContainer direction="column" additionalClassess={commonStyles.smallVerticalPadding}>
				<PrimaryContainer
					direction={isMobile ? "column" : "rowReverse"}
					additionalClassess={styles.heroSection}
					width="desktopFit"
					contentJustify={isMobile ? "center" : "right"}
				>
					<PrimaryContainer additionalClassess={!isMobile ? containersStyles.halfScreenContainer : ""}>
						<img alt="For teachers" src={ImgTop} className={landingPageStyles.landingPageImg} />
					</PrimaryContainer>
					<PrimaryContainer direction="column" contentJustify="left" contentAlignment="left" additionalClassess={!isMobile ? `${containersStyles.halfScreenContainer}` : ""} >
						<p className={`${commonStyles.basicHeader2} ${styles.heroHeader}`}>
							{t("manuals.header")}
						</p>
						<p className={`${commonStyles.basicText} ${styles.heroDescription}`}>
							{"Lorem ipsum dolor sit amet consectetur. Molestie mauris integer amet fringilla proin ac. A est quis quis aliquet et placerat nulla. Fermentum mi semper gravida ultrices risus. Porttitor id elementum enim elit lobortis in neque viverra. Dolor eget viverra velit scelerisque vulputate.Lorem ipsum dolor sit amet consectetur. Molestie mauris integer amet fringilla proin ac. A est quis quis aliquet et placerat nulla. Fermentum mi semper gravida ultrices risus. Porttitor id elementum enim elit lobortis in neque viverra. Dolor eget viverra velit scelerisque vulputate."}
						</p>
					</PrimaryContainer>
				</PrimaryContainer>
				<PrimaryContainer direction="column" additionalClassess={styles.materialsContainer} width="desktopFit">
					<div className={styles.materialsGrid}>
						{materials.map((item) => {
							const materialFromDb = materialsFiles?.find(({ materialNumber }) => materialNumber === item.materialNumber);
							return (
								<MaterialsCard
									key={`card-${item.materialNumber}`}
									header={t(`landing-page.carousel.${item.name}`)}
									description={t(`landing-page.carousel.${item.name}.description`)}
									picture={item.img}
									downloadAction={() => {
										if (!materialFromDb) return;
										downloadFile(getMaterialUrl(materialFromDb));
									}}
									resizeAction={() => {
										if (!materialFromDb) return;
										setCurrentVisibleMaterial(materialFromDb);
										setMaterialsViewerVisible(true);
									}}
								/>
							);
						})}
					</div>
				</PrimaryContainer>
			</PrimaryContainer>
			{
				materialsViewerVisible && currentVisibleMaterial && <Flipbook material={currentVisibleMaterial} onClose={closeFlipbook} />
			}
		</PageContainer>
	);
};
 
export default Materials;
 