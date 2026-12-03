import path from 'node:path';

const isProduction = process.env.NODE_ENV === 'production';
const configuredTemplatesDirectory = process.env.EMAIL_TEMPLATES_DIRECTORY;
const configuredTemplateExtension = process.env.EMAIL_TEMPLATE_EXTENSION;

export const emailConfig = {
    from: process.env.SENDGRID_FROM_EMAIL ?? '',
    templatesDirectory: path.resolve(
        isProduction && (!configuredTemplatesDirectory || configuredTemplatesDirectory === 'emails')
            ? path.join(process.cwd(), 'dist', 'emails')
            : configuredTemplatesDirectory ?? path.join(process.cwd(), 'emails'),
    ),
    templateExtension: isProduction && (!configuredTemplateExtension || configuredTemplateExtension === '.tsx')
        ? '.js'
        : configuredTemplateExtension ?? '.tsx',
};
