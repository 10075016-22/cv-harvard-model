import { Document, Font, Image, Link, Page, Path, StyleSheet, Svg, Text, View } from '@react-pdf/renderer';
import type { Style } from '@react-pdf/types';
import type { CVData } from '@/types/cv';
import {
  contactLines,
  dateRange,
  getLabels,
  languagesLine,
  printableEntries,
  referenceLines,
  splitBullets,
  type ContactPart,
} from '@/lib/cv-format';
import {
  PAGE_HEIGHT_PT,
  PAGE_WIDTH_PT,
  SIDEBAR_TOP,
  entryLines,
  getTemplate,
  sectionTitleBox,
  sidebarShapePath,
  type CVTemplate,
} from '@/lib/cv-templates';

// Sin partir palabras al final de línea: al extraer el texto del PDF, "An-droid" ya no se lee como "Android".
Font.registerHyphenationCallback((word) => [word]);

const FONTS = {
  serif: { regular: 'Times-Roman', bold: 'Times-Bold', italic: 'Times-Italic' },
  sans: { regular: 'Helvetica', bold: 'Helvetica-Bold', italic: 'Helvetica-Oblique' },
  mono: { regular: 'Courier', bold: 'Courier-Bold', italic: 'Courier-Oblique' },
} as const;

// Mismas medidas que la vista previa (components/cv-preview.tsx): ambas salen de lib/cv-templates.ts.
function createStyles(template: CVTemplate) {
  const font = FONTS[template.font];
  const band = template.headerStyle === 'band';
  const headerText = band ? template.bandText : template.bodyColor;
  const align = template.headerStyle === 'center' ? 'center' : 'left';

  return StyleSheet.create({
    page: {
      paddingVertical: template.paddingY,
      paddingHorizontal: template.paddingX,
      fontFamily: font.regular,
      fontSize: template.bodySize,
      lineHeight: template.lineHeight,
      color: template.bodyColor,
    },
    topBar: {
      height: template.topBarHeight,
      backgroundColor: template.topBarColor,
      marginTop: -template.paddingY,
      marginHorizontal: -template.paddingX,
      marginBottom: template.paddingY - template.topBarHeight,
    },
    columnsRow: {
      flexDirection: 'row',
      marginTop: template.sidebarHeader ? 0 : SIDEBAR_TOP,
    },
    sideColumn: {
      width: template.sidebarWidth,
      marginRight: template.sidebarGap,
    },
    mainColumn: {
      flex: 1,
      marginTop: -template.sectionGap,
    },
    sidePhoto: {
      alignItems: 'center',
    },
    sidebarBg: {
      position: 'absolute',
      top: 0,
      left: 0,
    },
    photoRing: {
      padding: 4,
      backgroundColor: '#fff',
      borderRadius: template.photoRound ? template.photoSize / 2 + 4 : 4,
    },
    sideHeader: {
      textAlign: 'center',
    },
    sideContact: {
      marginTop: 10,
      fontSize: template.contactSize,
      lineHeight: 1.5,
    },
    skillGroup: {
      marginTop: 5,
    },
    header: {
      color: headerText,
      ...(band
        ? {
            backgroundColor: template.bandColor,
            marginTop: -template.paddingY,
            marginHorizontal: -template.paddingX,
            paddingTop: template.paddingY - 8,
            paddingHorizontal: template.paddingX,
            paddingBottom: 14,
          }
        : {}),
      ...(template.headerRuleWidth > 0
        ? { borderBottomWidth: template.headerRuleWidth, borderBottomColor: template.headerRuleColor, paddingBottom: 8 }
        : {}),
    },
    headerRow: {
      flexDirection: 'row',
      alignItems: 'center',
    },
    headerSplit: {
      flexDirection: 'row',
      alignItems: 'flex-end',
      justifyContent: 'space-between',
    },
    headerMain: {
      flex: 1,
    },
    photo: {
      width: template.photoSize,
      height: template.photoSize,
      borderRadius: template.photoRound ? template.photoSize / 2 : 2,
      objectFit: 'cover',
    },
    name: {
      fontFamily: template.nameBold ? font.bold : font.regular,
      fontSize: template.nameSize,
      lineHeight: 1.2,
      letterSpacing: template.nameLetterSpacing,
      textTransform: template.nameUppercase ? 'uppercase' : 'none',
      textAlign: align,
      color: band ? template.bandText : template.nameColor,
    },
    sideName: {
      fontFamily: template.nameBold ? font.bold : font.regular,
      fontSize: template.nameSize,
      lineHeight: 1.2,
      letterSpacing: template.nameLetterSpacing,
      textTransform: template.nameUppercase ? 'uppercase' : 'none',
      textAlign: 'center',
      color: template.nameColor,
    },
    sideTitle: {
      fontSize: template.subtitleSize,
      marginTop: 3,
      textAlign: 'center',
    },
    title: {
      fontSize: template.subtitleSize,
      marginTop: 3,
      textAlign: align,
    },
    contactBlock: {
      marginTop: 5,
    },
    contact: {
      fontSize: template.contactSize,
      lineHeight: 1.4,
      textAlign: align,
    },
    contactRight: {
      fontSize: template.contactSize,
      lineHeight: 1.4,
      textAlign: 'right',
    },
    link: {
      color: headerText,
      textDecoration: 'none',
    },
    sideSectionTitle: {
      ...sectionTitleBox(template, true),
      fontFamily: template.sectionBold ? font.bold : font.regular,
      textTransform: template.sectionUppercase ? 'uppercase' : 'none',
    },
    contactItem: {
      marginTop: 3,
    },
    sectionTitle: {
      ...sectionTitleBox(template),
      fontFamily: template.sectionBold ? font.bold : font.regular,
      textTransform: template.sectionUppercase ? 'uppercase' : 'none',
    },
    entry: {
      marginTop: template.entryGap,
    },
    row: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'baseline',
    },
    rowLeft: {
      flex: 1,
      paddingRight: 12,
    },
    columns: {
      flexDirection: 'row',
    },
    dateColumn: {
      width: template.dateColumnWidth,
      paddingRight: 12,
      fontSize: template.bodySize - 1,
    },
    labelColumn: {
      width: template.dateColumnWidth,
      paddingRight: 12,
      fontFamily: font.bold,
      color: template.strongColor,
    },
    columnMain: {
      flex: 1,
    },
    indent: {
      marginLeft: template.layout === 'dateColumn' ? template.dateColumnWidth : 0,
    },
    bold: {
      fontFamily: font.bold,
      color: template.strongColor,
    },
    italic: {
      fontFamily: font.italic,
    },
    bullets: {
      marginTop: 2,
    },
    bullet: {
      flexDirection: 'row',
    },
    bulletMark: {
      width: 10,
    },
    bulletText: {
      flex: 1,
    },
    paragraph: {
      marginTop: 2,
    },
  });
}

type Styles = ReturnType<typeof createStyles>;

// getTemplate devuelve el mismo objeto para la misma plantilla y color, así que sirve de clave.
const styleCache = new WeakMap<CVTemplate, Styles>();
function stylesFor(template: CVTemplate) {
  if (!styleCache.has(template)) styleCache.set(template, createStyles(template));
  return styleCache.get(template)!;
}

function Row({ styles, left, right }: { styles: Styles; left: React.ReactNode; right?: string }) {
  return (
    <View style={styles.row}>
      <Text style={styles.rowLeft}>{left}</Text>
      {right ? <Text>{right}</Text> : null}
    </View>
  );
}

function Bullet({ styles, mark, children, style }: { styles: Styles; mark: string; children: string; style?: Style }) {
  return (
    <View style={style ? [styles.bullet, styles.indent, style] : [styles.bullet, styles.indent]} wrap={false}>
      <Text style={styles.bulletMark}>{mark}</Text>
      <Text style={styles.bulletText}>{children}</Text>
    </View>
  );
}

function ContactLines({ styles, lines, right }: { styles: Styles; lines: ContactPart[][]; right?: boolean }) {
  return (
    <>
      {lines.map((line, lineIndex) => (
        <Text key={lineIndex} style={right ? styles.contactRight : styles.contact}>
          {line.map((part, index) => (
            <Text key={index}>
              {index > 0 ? '  •  ' : ''}
              {part.href ? <Link src={part.href} style={styles.link}>{part.text}</Link> : part.text}
            </Text>
          ))}
        </Text>
      ))}
    </>
  );
}

function Header({ data, template, styles }: { data: CVData; template: CVTemplate; styles: Styles }) {
  const info = data.personalInfo;
  const contact = contactLines(info);
  const photo = template.photo !== 'none' && template.photo !== 'sidebar' && info.photo ? info.photo : null;

  const name = <Text style={styles.name}>{info.name}</Text>;
  const title = info.title ? <Text style={styles.title}>{info.title}</Text> : null;

  if (template.headerStyle === 'split') {
    return (
      <View style={[styles.header, styles.headerSplit]}>
        <View style={styles.headerMain}>
          {name}
          {title}
        </View>
        <View>
          <ContactLines styles={styles} lines={contact} right />
        </View>
      </View>
    );
  }

  const text = (
    <>
      {name}
      {title}
      {contact.length > 0 && (
        <View style={styles.contactBlock}>
          <ContactLines styles={styles} lines={contact} />
        </View>
      )}
    </>
  );
  // eslint-disable-next-line jsx-a11y/alt-text -- Image de @react-pdf no es un <img>: no admite alt.
  const image = photo ? <Image src={photo} style={styles.photo} /> : null;

  if (image && template.photo === 'top') {
    return (
      <View style={styles.header}>
        <View style={{ alignItems: 'center', marginBottom: 8 }}>{image}</View>
        {text}
      </View>
    );
  }
  if (image) {
    return (
      <View style={[styles.header, styles.headerRow]}>
        {template.photo === 'left' && <View style={{ marginRight: 14 }}>{image}</View>}
        <View style={styles.headerMain}>{text}</View>
        {template.photo === 'right' && <View style={{ marginLeft: 14 }}>{image}</View>}
      </View>
    );
  }
  return <View style={styles.header}>{text}</View>;
}

export function CVDocument({ data }: { data: CVData }) {
  const t = getLabels(data.locale);
  const template = getTemplate(data.template, data.color);
  const styles = stylesFor(template);
  const info = data.personalInfo;
  const dateColumn = template.layout === 'dateColumn';
  const { experience, education, skills, languages, complementary, references } = printableEntries(data);
  const skillLines = [
    ...skills.map((item) => ({ label: item.category, text: item.items.join(', ') })),
    ...(languages.length > 0 ? [{ label: t.languages, text: languagesLine(languages) }] : []),
  ];

  /** Encabezado de una entrada (empresa/cargo o institución/título) según la plantilla. */
  const entryHeading = (entry: { organization: string; role: string; location?: string; dates: string }) => {
    const lines = entryLines(template, entry);
    if (template.entryStyle === 'dateFirst') {
      return (
        <>
          <Text style={styles.bold}>{entry.dates}</Text>
          <Text>{entry.role}</Text>
          <Text>{[entry.organization, entry.location].filter(Boolean).join(' · ')}</Text>
        </>
      );
    }
    if (dateColumn) {
      return (
        <View style={styles.columns}>
          <View style={styles.dateColumn}>
            <Text>{entry.dates}</Text>
            {entry.location ? <Text>{entry.location}</Text> : null}
          </View>
          <View style={styles.columnMain}>
            <Text style={styles.bold}>{lines.primary}</Text>
            <Text style={styles.italic}>{lines.secondary}</Text>
          </View>
        </View>
      );
    }
    return (
      <>
        <Row styles={styles} left={<Text style={styles.bold}>{lines.primary}</Text>} right={lines.primaryRight} />
        <Row styles={styles} left={<Text style={styles.italic}>{lines.secondary}</Text>} right={lines.secondaryRight} />
      </>
    );
  };

  const sidebarLayout = template.layout === 'sidebar';
  const profileNode = data.profile.trim() ? (
    <View wrap={false}>
      <Text style={sidebarLayout ? styles.sideSectionTitle : styles.sectionTitle}>{template.aboutTitle ? t.about : t.profile}</Text>
      <Text>{data.profile}</Text>
    </View>
  ) : null;

  const experienceNodes = experience.map((item, index) => {
    const [firstBullet, ...restBullets] = splitBullets(item.description);
    return (
      <View key={index} style={index > 0 ? styles.entry : undefined}>
        {/* Grupo indivisible: el título de sección y el encabezado nunca quedan solos al final de una página. */}
        <View wrap={false}>
          {index === 0 && <Text style={styles.sectionTitle}>{t.experience}</Text>}
          {entryHeading({ organization: item.company, role: item.position, location: item.location, dates: dateRange(item, data.locale) })}
          {firstBullet ? <Bullet styles={styles} mark={template.bullet} style={styles.bullets}>{firstBullet}</Bullet> : null}
        </View>
        {restBullets.map((point, i) => (
          <Bullet key={i} styles={styles} mark={template.bullet}>{point}</Bullet>
        ))}
      </View>
    );
  });

  const educationNodes = education.map((item, index) => (
    <View key={index} style={index > 0 ? styles.entry : undefined} wrap={false}>
      {index === 0 && <Text style={styles.sectionTitle}>{t.education}</Text>}
      {entryHeading({ organization: item.institution, role: item.degree, location: item.location, dates: dateRange(item, data.locale) })}
      {item.description ? <Text style={[styles.paragraph, styles.indent]}>{item.description}</Text> : null}
    </View>
  ));

  const skillNodes = skillLines.map((line, index) => (
    <View key={index} wrap={false}>
      {index === 0 && <Text style={styles.sectionTitle}>{t.skills}</Text>}
      {dateColumn ? (
        <View style={styles.columns}>
          <Text style={styles.labelColumn}>{line.label}</Text>
          <Text style={styles.columnMain}>{line.text}</Text>
        </View>
      ) : (
        <Text>
          {line.label ? <Text style={styles.bold}>{line.label}: </Text> : null}
          {line.text}
        </Text>
      )}
    </View>
  ));

  const complementaryNodes = complementary.map((item, index) => {
    const text = (
      <>
        <Text style={styles.bold}>{item.title}</Text>
        {[item.institution, item.type].filter(Boolean).map((part) => `, ${part}`).join('')}
      </>
    );
    return (
      <View key={index} wrap={false}>
        {index === 0 && <Text style={styles.sectionTitle}>{t.complementary}</Text>}
        {dateColumn ? (
          <View style={styles.columns}>
            <Text style={styles.dateColumn}>{dateRange(item, data.locale)}</Text>
            <Text style={styles.columnMain}>{text}</Text>
          </View>
        ) : (
          <Row styles={styles} left={text} right={dateRange(item, data.locale)} />
        )}
      </View>
    );
  });

  const referenceNodes = (template.references ? references : []).map((item, index) => {
    const { role, contact } = referenceLines(item);
    const kind = t.referenceKind[item.kind];
    const details = (
      <>
        {role ? <Text>{role}</Text> : null}
        {contact ? <Text>{contact}</Text> : null}
      </>
    );
    return (
      <View key={index} style={index > 0 ? styles.entry : undefined} wrap={false}>
        {index === 0 && <Text style={styles.sectionTitle}>{t.references}</Text>}
        {dateColumn ? (
          <View style={styles.columns}>
            <Text style={styles.dateColumn}>{kind}</Text>
            <View style={styles.columnMain}>
              <Text style={styles.bold}>{item.name}</Text>
              {details}
            </View>
          </View>
        ) : (
          <>
            <Row styles={styles} left={<Text style={styles.bold}>{item.name}</Text>} right={kind} />
            {details}
          </>
        )}
      </View>
    );
  });

  const sidePhoto = template.photo === 'sidebar' && info.photo ? info.photo : null;
  const skillOnlyNodes = skills.map((item, index) => (
    <View key={index} wrap={false}>
      {index === 0 && <Text style={styles.sectionTitle}>{t.skills}</Text>}
      {template.skillsAsBullets ? (
        <View style={styles.bullet}>
          <Text style={styles.bulletMark}>{template.bullet}</Text>
          <Text style={styles.bulletText}>
            {item.category ? <Text style={styles.bold}>{item.category}: </Text> : null}
            {item.items.join(', ')}
          </Text>
        </View>
      ) : (
        <Text>
          {item.category ? <Text style={styles.bold}>{item.category}: </Text> : null}
          {item.items.join(', ')}
        </Text>
      )}
    </View>
  ));
  const sideTop = !!sidePhoto || template.sidebarHeader;
  // eslint-disable-next-line jsx-a11y/alt-text -- Image de @react-pdf no es un <img>: no admite alt.
  const sideImage = sidePhoto ? <Image src={sidePhoto} style={styles.photo} /> : null;

  return (
    <Document title={info.name} author={info.name} subject={info.title} language={data.locale === 'en' ? 'en' : 'es'}>
      <Page size="A4" style={styles.page}>
        {sidebarLayout && template.sidebarBg ? (
          <Svg fixed style={styles.sidebarBg} width={PAGE_WIDTH_PT} height={PAGE_HEIGHT_PT} viewBox={`0 0 ${PAGE_WIDTH_PT} ${PAGE_HEIGHT_PT}`}>
            <Path d={sidebarShapePath(template)} fill={template.sidebarBg} />
          </Svg>
        ) : null}
        {template.topBarHeight > 0 && <View style={styles.topBar} />}
        {!(template.layout === 'sidebar' && template.sidebarHeader) && <Header data={data} template={template} styles={styles} />}

        {template.layout === 'sidebar' ? (
          <View style={styles.columnsRow}>
            <View style={styles.sideColumn}>
              {sideImage && (
                <View style={styles.sidePhoto}>
                  {template.sidebarBg ? <View style={styles.photoRing}>{sideImage}</View> : sideImage}
                </View>
              )}
              {template.sidebarHeader && (
                <View style={{ marginTop: sidePhoto ? 10 : 0 }}>
                  <Text style={styles.sideName}>{info.name}</Text>
                  {info.title ? <Text style={styles.sideTitle}>{info.title}</Text> : null}
                  <View style={styles.sideContact}>
                    {contactLines(info).flat().map((part, index) => {
                      const value = part.href ? <Link src={part.href} style={styles.link}>{part.text}</Link> : part.text;
                      return template.sidebarContactLabels ? (
                        <View key={index} style={index > 0 ? styles.contactItem : undefined}>
                          <Text style={styles.bold}>{t.contact[part.kind]}</Text>
                          <Text>{value}</Text>
                        </View>
                      ) : (
                        <Text key={index}>{value}</Text>
                      );
                    })}
                  </View>
                </View>
              )}
              {/* Sin nada encima, el margen negativo anula el espacio superior del primer título de la columna. */}
              <View style={{ marginTop: sideTop ? 0 : -template.sectionGap }}>
                {profileNode}
                {languages.map((item, index) => (
                  <View key={index} wrap={false}>
                    {index === 0 && <Text style={styles.sideSectionTitle}>{t.languages}</Text>}
                    <Text>
                      <Text style={styles.bold}>{item.language}</Text>
                      {item.level ? `: ${item.level}` : ''}
                    </Text>
                  </View>
                ))}
                {template.sidebarSkills &&
                  skills.map((item, index) => (
                    <View key={index} wrap={false}>
                      {index === 0 && <Text style={styles.sideSectionTitle}>{t.skills}</Text>}
                      <View style={index > 0 ? styles.skillGroup : undefined}>
                        {item.category ? <Text style={styles.bold}>{item.category}</Text> : null}
                        <Text>{item.items.join(', ')}</Text>
                      </View>
                    </View>
                  ))}
              </View>
            </View>
            <View style={styles.mainColumn}>
              {experienceNodes}
              {educationNodes}
              {!template.sidebarSkills && skillOnlyNodes}
              {complementaryNodes}
              {referenceNodes}
            </View>
          </View>
        ) : (
          <>
            {profileNode}
            {experienceNodes}
            {educationNodes}
            {skillNodes}
            {complementaryNodes}
            {referenceNodes}
          </>
        )}
      </Page>
    </Document>
  );
}
