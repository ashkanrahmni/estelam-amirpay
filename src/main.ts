/* eslint-disable @typescript-eslint/no-unused-vars */
import { NestFactory } from "@nestjs/core";
import { AppModule } from "./app.module";
import { DocumentBuilder, SwaggerModule } from "@nestjs/swagger";
import { ValidationPipe } from "@nestjs/common";
import { NestExpressApplication } from "@nestjs/platform-express";
import { join } from "path";

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);

  // Enable CORS
  app.enableCors({
    origin: true,
    credentials: true,
  });

  // Enable cookie parser
  const cookieParser = require('cookie-parser');
  app.use(cookieParser());

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    })
  );
  app.useStaticAssets(join(__dirname, '..', 'public'));
  app.setBaseViewsDir(join(__dirname, '..', 'views'));
  
  const hbs = require('hbs');
  const handlebars = hbs.handlebars || require('handlebars');
  const fs = require('fs');
  const viewsPath = join(__dirname, '..', 'views');
  
  handlebars.registerHelper('eq', function(a, b) {
    return a === b;
  });
  
  handlebars.registerHelper('json', function(context) {
    return JSON.stringify(context);
  });

  handlebars.registerHelper('length', function(str) {
    return str ? str.length : 0;
  });

  handlebars.registerHelper('substring', function(str, start, end) {
    if (!str) return '';
    return str.substring(start, end);
  });

  handlebars.registerHelper('subtract', function(a, b) {
    return a - b;
  });

  handlebars.registerHelper('gt', function(a, b) {
    return a > b;
  });
  
  const partials = ['landing', 'login', 'register', 'dashboard', 'error', 'verify', 'api-keys', 'forgot-password', 'reset-password'];
  partials.forEach(partialName => {
    const partialPath = join(viewsPath, `${partialName}.hbs`);
    if (fs.existsSync(partialPath)) {
      const partialContent = fs.readFileSync(partialPath, 'utf8');
      handlebars.registerPartial(partialName, partialContent);
    }
  });
  
  // Configure hbs engine with custom options
  // Use handlebars directly instead of hbs to avoid auto-discovery issues
  app.engine('hbs', (filePath: string, options: any, callback: any) => {
    fs.readFile(filePath, 'utf8', (err, content) => {
      if (err) return callback(err);
      try {
        // Enable prototype access to avoid warnings with Mongoose documents
        const runtimeOptions = {
          allowProtoPropertiesByDefault: true,
          allowProtoMethodsByDefault: true,
        };
        const rendered = handlebars.compile(content)(options, runtimeOptions);
        callback(null, rendered);
      } catch (compileErr) {
        callback(compileErr);
      }
    });
  });
  
  app.setViewEngine('hbs');

  const config = new DocumentBuilder()
    .setTitle("Estelam Service API")
    .setDescription(
      "سرویس استعلام و تطبیق اطلاعات  امیر پی "
    )
    .addTag("AuthenticatiFon")
    .addTag("Service Validation")
    .addBearerAuth(
      {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        name: 'JWT',
        description: 'Enter JWT token',
        in: 'header',
      },
      'JWT-auth',
    )
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup("api", app, document, {
    customSiteTitle: "Amir Pay Estelam API Documentation",
  });

  await app.listen(process.env.PORT || 4500);
}
bootstrap();
