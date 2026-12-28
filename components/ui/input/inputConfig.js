import { t } from "../../../i18n/t";
export const INPUT_TYPES = {
  text: {
    get placeholder() {
    return t("Enter text");
  },
    keyboardType: "default",
    textContentType: "none",
    autoComplete: "off",
    autoCapitalize: "sentences",
    autoCorrect: true,
  },
  name: {
    get placeholder() {
    return t("John Doe");
  },
    keyboardType: "default",
    textContentType: "name",
    autoComplete: "name",
    autoCapitalize: "words",
  },
  email: {
    placeholder: "example@gmail.com",
    keyboardType: "email-address",
    textContentType: "emailAddress",
    autoComplete: "email",
    autoCapitalize: "none",
    autoCorrect: false,
  },
  password: {
    get placeholder() {
    return t("Enter Password");
  },
    keyboardType: "default",
    textContentType: "password",
    autoComplete: "password",
    secureTextEntry: true,
    autoCapitalize: "none",
    autoCorrect: false,
  },
  tel: {
    placeholder: "+237 6XX XXX XXX",
    keyboardType: "phone-pad",
    textContentType: "telephoneNumber",
    autoComplete: "tel",
  }
};