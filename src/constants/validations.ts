import * as Yup from 'yup';
import moment from 'moment';

const GSTIN_STRICT_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;
const GSTIN_RELAXED_REGEX = /^[0-9]{2}[A-Z0-9]{13}$/;

/** Validates a 15-character GSTIN against strict and relaxed Indian GSTIN patterns. */
export const validateGSTINFormat = (value?: string | null): boolean => {
  if (!value) return false;
  const normalized = String(value).trim().toUpperCase();
  return GSTIN_STRICT_REGEX.test(normalized) || GSTIN_RELAXED_REGEX.test(normalized);
};

//# Verhoeff algorithm tables
const d = [
  [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
  [1, 2, 3, 4, 0, 6, 7, 8, 9, 5],
  [2, 3, 4, 0, 1, 7, 8, 9, 5, 6],
  [3, 4, 0, 1, 2, 8, 9, 5, 6, 7],
  [4, 0, 1, 2, 3, 9, 5, 6, 7, 8],
  [5, 9, 8, 7, 6, 0, 4, 3, 2, 1],
  [6, 5, 9, 8, 7, 1, 0, 4, 3, 2],
  [7, 6, 5, 9, 8, 2, 1, 0, 4, 3],
  [8, 7, 6, 5, 9, 3, 2, 1, 0, 4],
  [9, 8, 7, 6, 5, 4, 3, 2, 1, 0]
];

const p = [
  [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
  [1, 5, 7, 6, 2, 8, 3, 0, 9, 4],
  [5, 8, 0, 3, 7, 9, 6, 1, 4, 2],
  [8, 9, 1, 6, 0, 4, 3, 5, 2, 7],
  [9, 4, 5, 3, 1, 2, 6, 8, 7, 0],
  [4, 2, 8, 6, 5, 7, 3, 9, 0, 1],
  [2, 7, 9, 3, 8, 0, 6, 4, 1, 5],
  [7, 0, 4, 6, 9, 1, 3, 2, 5, 8]
];

// const inv = [0, 4, 3, 2, 1, 5, 6, 7, 8, 9];

//# Validate Aadhaar using Verhoeff checksum
export function isValidAadhaar(aadhar: string) {
  if (!/^[0-9]{12}$/.test(aadhar)) return false;

  let c = 0;
  let array = aadhar.split("").reverse().map(Number);

  array.forEach((num, i) => {
    c = d[c][p[i % 8][num]];
  });

  return c === 0;
}

//# Validation for Name with default case handle: no only number, no special characters
const nameFieldValidation = (fieldLabel = "Name") => {
  return Yup.string()
    .required(` is required`)
    .test(
      "no-special-chars",
      ` cannot contain special characters`,
      (value) => {
        if (!value) return true;

        // If Company or Bank name → allow dot
        const allowDot = ["Company Name", "Bank Name", "Terms Name"].includes(fieldLabel);

        const regex = allowDot
          ? /^[A-Za-z0-9 .]+$/      // allow dot
          : /^[A-Za-z0-9 ]+$/;      // no dot

        return regex.test(value);
      }
    )
    .test(
      "not-only-numbers",
      ` cannot be only numbers`,
      (value) => {
        if (!value) return true;
        return !/^[0-9]+$/.test(value);
      }
    );
};

//# validation for name
const usernameValidation = (
  fieldLabel = "Username",
  min = 3,
  max = 50
) => {
  return Yup.string()
    .required(` is required`)
    .trim(` cannot start or end with spaces`)
    .min(min, ` must be at least ${min} characters`)
    .max(max, ` must be at most ${max} characters`)
    .matches(
      /^[A-Za-z0-9._]+( [A-Za-z0-9._]+)*$/,
      ` can contain letters, numbers, dot (.), underscore (_) and spaces`
    )
    // .test(
    //     "no-spaces",
    //     ` cannot contain spaces`,
    //     (value) => !value || !/\s/.test(value)
    // )
    .test(
      "not-only-numbers",
      ` cannot be only numbers`,
      (value) => !value || !/^[0-9]+$/.test(value)
    );
};

//# validation for name
const usernameValidationWithExtraSign = (
  fieldLabel = "Username",
  min = 3,
  max = 50
) => {
  return Yup.string()
    .required(` is required`)
    .trim(` cannot start or end with spaces`)
    .min(min, ` must be at least ${min} characters`)
    .max(max, ` must be at most ${max} characters`)
    .matches(
      /^[A-Za-z0-9._/-]+( [A-Za-z0-9._/-]+)*$/,
      ` can contain letters, numbers, dot (.), underscore (_), forward slash (/) and spaces`
    )
    // .test(
    //     "no-spaces",
    //     ` cannot contain spaces`,
    //     (value) => !value || !/\s/.test(value)
    // )
    .test(
      "not-only-numbers",
      ` cannot be only numbers`,
      (value) => !value || !/^[0-9]+$/.test(value)
    );
};

//# Validation for Address
const addressValidation = () =>
  Yup.string()
    .required(` is required`)
    .min(5, ` is too short`)
    .max(255, ` is too long`)
    .test(
      "valid-address",
      ` contains invalid characters`,
      (value) => {
        if (!value) return true;

        // Allow common address characters
        const regex = /^[A-Za-z0-9 ,.\-/#\n\r]+$/;
        return regex.test(value);
      }
    );

//# Validation for Aadhaar
let aadhar_no = Yup.string()
  .nullable()
  .notRequired()
  .test("aadhar-length", "Aadhaar must be exactly 12 digits", (value) => {
    if (!value) return true;
    return /^[0-9]{12}$/.test(value);
  })
  .test(
    "aadhar-checksum",
    "Invalid Aadhaar number (checksum mismatch)",
    (value) => {
      if (!value) return true;
      return isValidAadhaar(value);
    }
  );

let pan_no = Yup.string()
  .nullable()
  .notRequired()
  .transform((val) => (val ? val.toUpperCase().trim() : val)) // auto uppercase + trim
  .test("pan-length", "PAN must be exactly 10 characters", (value) => {
    if (!value) return true; // optional
    return value.length === 10;
  })
  .test(
    "pan-pattern",
    "Invalid PAN format (must be AAAAA9999A)",
    (value) => {
      if (!value) return true;
      return /^[A-Z]{5}[0-9]{4}[A-Z]$/.test(value);
    }
  )
  .test(
    "pan-no-same-char",
    "PAN cannot contain all repeated characters (e.g., AAAAA1111A)",
    (value) => {
      if (!value) return true;
      return !/^([A-Z])\1{4}([0-9])\2{3}([A-Z])$/.test(value);
    }
  )
  .test(
    "pan-4th-char",
    "Invalid PAN category (4th character must be one of: P, C, H, F, A, T, B, L, J, G)",
    (value) => {
      if (!value) return true;
      const allowed = ["P", "C", "H", "F", "A", "T", "B", "L", "J", "G"];
      return allowed.includes(value[3]); // 4th character
    }
  );

let udyam_no = Yup.string()
  .nullable()
  .notRequired()
  .test(
    "udyam-format",
    "Invalid Udyam Registration Number format",
    function (value) {
      if (!value) return true;

      // Rule 1: Prefix Validation
      if (!value.startsWith("UDYAM-")) {
        return this.createError({ message: "Invalid Udyam prefix" });
      }

      // Check structure: UDYAM-XX-XX-XXXXXXX
      const parts = value.split("-");
      if (parts.length !== 4) {
        return this.createError({ message: "Invalid Udyam Registration Number format" });
      }

      // Rule 2: State Code Validation (2 uppercase alphabets)
      const stateCode = parts[1];
      if (!/^[A-Z]{2}$/.test(stateCode)) {
        return this.createError({ message: "Invalid state code" });
      }

      // Rule 3: District Code Validation (2 numeric digits)
      const districtCode = parts[2];
      if (!/^\d{2}$/.test(districtCode)) {
        return this.createError({ message: "Invalid district code" });
      }

      // Rule 4: Registration Number Validation (7 numeric digits)
      const regNo = parts[3];
      if (!/^\d{7}$/.test(regNo)) {
        return this.createError({ message: "Invalid Udyam Registration Number format" });
      }

      return true;
    }
  );

export const pastOrTodayDateValidation = Yup.string()
  .required(" is required")
  .test("valid-date", " is invalid", (value) => {
    if (!value) return true;
    return moment(value, "YYYY-MM-DD", true).isValid() || moment(value).isValid();
  })
  .test("not-future-date", " cannot be a future date", (value) => {
    if (!value) return true;
    return !moment(value).startOf("day").isAfter(moment().startOf("day"));
  });

let customer_phone_no = Yup.string().matches(/^[0-9]{10}$/, " must be 10 digits long").required(" is required");

export const validationSchemas: any = {
  email: Yup.string()
    .email(' Invalid email address')
    .required(' is required'),
  vendor_email: Yup.string()
    .email(' Invalid email address')
    .required(' is required'),

  password: Yup.string()
    .min(8, " Min 8 characters required")
    .max(15, " Max 15 characters allowed")
    .test("uppercase", " Required 1 Caps", value =>
      /[A-Z]/.test(value || "")
    )
    .test("lowercase", "Required 1 small", value =>
      /[a-z]/.test(value || "")
    )
    .test("number", "Required 1 number", value =>
      /[0-9]/.test(value || "")
    )
    .test("special", "Required 1 special character", value =>
      /[#$^+=!*()@%&]/.test(value || "")
    )
    .required(" is required"),

  otp: Yup.string()
    .matches(/^\d{6}$/, 'OTP must be a 6-digit number')
    .required('OTP is required'),

  newPassword: Yup.string()
    .min(8, "Min 8 characters required")
    .max(15, "Max 15 characters allowed")
    .matches(
      /^(?=.*[a-z])(?=.*[A-Z])(?=.*[0-9])(?=.*[#$^+=!*()@%&]).{8,15}$/,
      "Required 1 Caps, 1 small, 1 special character, 1 number"
    )
    .required("New Password is required"),

  confirmNewPassword: Yup.string()
    .oneOf([Yup.ref("newPassword")], "Passwords do not match")
    .required("Confirm New Password is required"),

  first_name: usernameValidation("First Name", 3, 50),

  last_name: usernameValidation("last_name", 3, 50),

  role_id: Yup.string().required(" is required"),

  client_name: Yup.string().required(" is required"),

  address: addressValidation(),

  gst_number: Yup.string().required("GST number is required"),

  business_category_id: Yup.string().required("Business category is required"),

  product_category_name: Yup.string().required(" is required"),
  category_name: usernameValidation("Category Name", 3, 50),

  subscription_type: Yup.string().required(" is required"),
  price: Yup.string().required(" is required"),

  max_user: Yup.string().required(" is required"),
  max_branches: Yup.string().required(" is required"),
  max_warehouse: Yup.string().required(" is required"),

  category_id: Yup.string().required(" is required"),
  description: Yup.string()
    .required(" is required")
    .test("len", "Maximum 100 characters allowed", (val) => !val || val.length < 100)
    .test(
      "valid-description",
      " contains invalid characters",
      (value) => {
        if (!value) return true;

        // allow text, numbers, punctuation, new lines
        const regex = /^[A-Za-z0-9\s,.\-/#:;()[\]\n\r%*'’]+$/;
        return regex.test(value);
      }
    ),
  details: Yup.string()
    .required(" is required")
    .max(255, " must be at most 255 characters")
    .test(
      "valid-details",
      " contains invalid characters",
      (value) => {
        if (!value) return true;

        // single line only
        const regex = /^[A-Za-z0-9 ,.\-/#()%]+$/;
        return regex.test(value);
      }
    )
    .test(
      "not-only-numbers",
      " cannot be only numbers",
      (value) => {
        if (!value) return true;
        return !/^[0-9]+$/.test(value);
      }
    ),
  product_name: usernameValidation("Product Name", 3, 50),
  hsn_code: Yup.string()
    .max(20, " must be at most 20 characters")
    .required(" is required"),
  gst_rate: Yup.number()
    .typeError(" must be a number")
    .min(0, " must be at least 0")
    .max(999.99, " must be less than or equal to 999.99")
    .test(
      "max-decimals",
      " must have up to 2 decimal places",
      value => value === undefined || /^\d{0,3}(\.\d{1,2})?$/.test(value.toString())
    )
    .required(" is required"),

  product_id: Yup.string().required(" is required"),
  variant_code: Yup.string().required(" is required"),
  type: Yup.string().required(" is required"),
  code: Yup.string()
    .transform((v) => v?.trim() || "")
    .required("Code is required")
    .matches(/^[0-9]+$/, "Code must be numeric only")
    .min(4, "Code must be between 4 and 8 digits")
    .max(8, "Code must be between 4 and 8 digits"),
  rate: Yup.string().required(" is required"),
  store_name: usernameValidation("Store Name", 3, 50),

  user_name: usernameValidation("User Name", 3, 50),

  vendor_name: usernameValidation("Vendor Name", 3, 50),
  bank_name: usernameValidation("Bank Name", 3, 50),
  branch_name: usernameValidation("Branch Name", 3, 50),
  upi_id: Yup.string().required(" is required"),
  swift_code: Yup.string().required(" is required"),
  payment_terms: Yup.string().required(" is required"),
  ifsc_code: Yup.string()
    .required(" is required - e.g: SBIN0001537")
    .transform((value) => value?.toUpperCase().trim()) // auto uppercase + trim
    .test(
      "ifsc-format",
      "Invalid IFSC Code format",
      (value) => {
        if (!value) return false;
        return /^[A-Z]{4}0[A-Z0-9]{6}$/.test(value);
      }
    ),
  cgst: Yup.string().required(" is required"),
  sgst: Yup.string().required(" is required"),
  po_date: pastOrTodayDateValidation,
  po_return_date: pastOrTodayDateValidation,
  quotation_date: pastOrTodayDateValidation,
  dc_date: pastOrTodayDateValidation,
  so_return_date: pastOrTodayDateValidation,
  inquiry_date: pastOrTodayDateValidation,
  vendor_id: Yup.string().required(" is required"),
  store_id: Yup.string().required(" is required"),
  // price: Yup.string().required(" is required"),
  quantity: Yup.string().required(" is required"),
  items: Yup.array().of(
    Yup.object().shape({
      price: Yup.number()
        .moreThan(0, 'Price must be greater than 0')
        .required('Price is required'),
      quantity: Yup.number()
        .moreThan(0, 'Quantity must be greater than 0')
        .required('Quantity is required'),
    })
  ).min(1, 'At least one item is required'),
  so_date: pastOrTodayDateValidation,
  customer_id: Yup.string().required(" is required"),
  customer_phone_no: Yup.string().required(" is required"),
  address_id: Yup.string().required(" is required"),
  low_stock_limit: Yup.number().required(" is required").integer("Only whole numbers are allowed"),
  // address: Yup.string().required(" is required"),
  from_store_id: Yup.string().required("From Store is required"),
  to_store_id: Yup.string().required("To Store is required"),
  customer_name: usernameValidation("Customer Name", 3, 50),
  template_name: usernameValidation("Template Name", 3, 50),
  phone_no: Yup.string().matches(/^[0-9]{10}$/, " must be 10 digits long").required(" is required"),
  state: Yup.string().required(" is required"),
  city: Yup.string().required(" is required"),
  street: Yup.string().required(" is required"),
  pincode: Yup.string().required(" is required"),
  tax_category_name: Yup.string().required(" is required"),
  tax_template: Yup.string().required(" is required"),
  line1: Yup.string().required(" is required"),
  // line2: Yup.string().required(" is required"),
  zipcode: Yup.string().required(" is required").matches(/^[0-9]{6}$/, " must be 6 digits long"),
  tax_type_name: Yup.string().required(" is required"),
  uom_name: Yup.string().required(" is required"),
  uom_code: Yup.string()
    .required(" is required")
    .transform((v) => v?.toUpperCase().trim()) // auto uppercase + trim spaces
    .matches(/^[A-Z0-9_-]+$/, "UOM Code can contain only uppercase letters, numbers, hyphen (-), or underscore (_)")
    .min(1, "UOM Code must be at least 1 character")
    .max(10, "UOM Code cannot exceed 10 characters")
    .test(
      "no-spaces",
      " cannot contain spaces",
      (value) => !/\s/.test(value)
    )
    .test(
      "not-only-numbers",
      ` cannot be only numbers`,
      (value) => {
        if (!value) return true;
        return !/^[0-9]+$/.test(value);
      }
    ),
  uom_id: Yup.string().required(" is required"),
  product_code: Yup.string().required(" is required"),
  grn_date: pastOrTodayDateValidation,
  bill_no: Yup.string().required(" is required"),
  location_name: Yup.string().required(" is required"),
  gstin: Yup.string()
    .required(" is required")
    .test(
      "gstin-format",
      "Invalid GSTIN format - e.g: 05AALFP1139Q003",
      value => validateGSTINFormat(value)
    ),
  stock_account_id: Yup.string().required(" is required"),
  cancel_reason: Yup.string().required(" is required"),
  reason: Yup.string().required(" is required"),
  cart_token_code: usernameValidation("Cart Token Code", 3, 50),
  cart_token_name: usernameValidation("Cart Token Name", 3, 50),
  branches: Yup.array().min(1, " is required").required(" is required"),
  role_name: usernameValidation("Role Name", 3, 50),
  company_id: Yup.string().required(" is required"),
  company_name: usernameValidation("Company Name", 3, 50),
  phone: Yup.string()
    .matches(/^[0-9]{10}$/, " must be 10 digits long")
    .required(" is required"),
  terms_name: usernameValidation("Terms Name", 3, 50),
  // type: Yup.string().required(" is required"),
  terms_text: Yup.string().required(" is required"),
  terms_id: Yup.string().required(" is required"),
  selling_price: Yup.string().required(" is required"),
  mrp: Yup.string().nullable(),
  wholesale_price: Yup.string().nullable(),
  retail_price: Yup.string().nullable(),
  special_price: Yup.string().nullable(),
  selling_code: Yup.string().max(40, " must be at most 40 characters").nullable(),
  purchase_code: Yup.string().max(40, " must be at most 40 characters").nullable(),
  account_name: usernameValidationWithExtraSign("Account Name", 3, 50),
  account_number: Yup.string().required(" is required"),
  root_type: Yup.string().required(" is required"),
  parent_id: Yup.string()
    .test('valid-parent-id', ' is required', (value: any) => value !== null && value !== undefined && value !== '0' && value !== 0 && value !== ''
    )
    .required(" is required"),
  name: Yup.string().required(" is required"),
  section: Yup.string().required(" is required"),
  entity: Yup.string().required(" is required"),
  from_date: Yup.string().required(" is required"),
  to_date: Yup.string().required(" is required"),
  tax_rate: Yup.number().required(" is required").min(0, " must be a positive number")
    .max(100, " must be less than or equal to 100")
    .test(
      "max-decimals",
      " must have up to 2 decimal places",
      value => value === undefined || /^\d{0,3}(\.\d{1,2})?$/.test(value.toString())
    ),
  single_txn_threshold: Yup.number().required(" is required").min(0, " must be a positive number")
    .test(
      "max-decimals",
      " must have up to 2 decimal places",
      value => value === undefined || /^\d{0,13}(\.\d{1,2})?$/.test(value.toString())
    ),
  cumulative_threshold: Yup.number().required(" is required").min(0, " must be a positive number")
    .test(
      "max-decimals",
      " must have up to 2 decimal places",
      value => value === undefined || /^\d{0,13}(\.\d{1,2})?$/.test(value.toString())
    ),
  account_id: Yup.string().required(" is required"),
  voucher_type: Yup.string().required(" is required"),
  narration: Yup.string().required(" is required"),
  payment_type: Yup.string().required(" is required"),
  mode_of_payment: Yup.string().required(" is required"),
  reference_type: Yup.string().required(" is required"),
  party_id: Yup.string().required(" is required"),
  payment_date: Yup.string().required(" is required"),
  payment_mode: Yup.string().required(" is required"),
  amount: Yup.number().required(" is required"),
  reference_id: Yup.string().required(" is required"),
  permission_template_id: Yup.string().required(" is required"),
  quick_pin: Yup.string()
    .nullable()
    .notRequired()
    .matches(/^\d{6}$/, 'Quick PIN must be exactly 6 digits'),
  aadhar_no: aadhar_no,
  pan_no: pan_no,
  account_holder_name: usernameValidation("Account Holder Name", 3, 100),
  base_uom_id: Yup.string().required(" is required"),
  title: Yup.string().required(" is required"),
  conversion_factor: Yup.number()
    .required(" is required")
    .min(0.0001, "Factor must be greater than 0"),
  from_uom_id: Yup.string().required(" is required"),
  to_uom_id: Yup.string().required(" is required"),
  reorder_qty: Yup.number().notRequired().integer("Only whole numbers are allowed"),
  reorder_level: Yup.number().notRequired().integer("Only whole numbers are allowed"),
};

export let customerGstin = Yup.string()
  .nullable()
  .notRequired()
  .test(
    "gstin-format",
    "Invalid GSTIN format - e.g: 05AALFP1139Q003",
    value => !value || validateGSTINFormat(value)
  );

export const customerValidationSchema = Yup.object().shape({
  customer_name: usernameValidation("Customer Name", 3, 100),
  phone_no: customer_phone_no,
  gstin: customerGstin,
  aadhar_no: aadhar_no,
  pan_no: pan_no,
  msme_number: udyam_no,
})

export const soSchema = Yup.object().shape({
  so_date: pastOrTodayDateValidation,
  store_id: Yup.string().required(" is required"),
  customer_name: usernameValidation("Customer Name", 3, 100),
  gstin: customerGstin,
  aadhar_no: aadhar_no,
  pan_no: pan_no,
  phone_no: customer_phone_no,

  billing_address: Yup.object().shape({
    state: Yup.string().notRequired(),
    city: Yup.string().notRequired(),
    street: Yup.string().notRequired(),
    street_line2: Yup.string().notRequired(),
    pincode: Yup.string()
      .matches(/^[0-9]{6}$/, " must be 6 digits long")
      .notRequired(),
  }),

  shipping_address: Yup.object().shape({
    state: Yup.string().notRequired(),
    city: Yup.string().notRequired(),
    street: Yup.string().notRequired(),
    street_line2: Yup.string().notRequired(),
    pincode: Yup.string()
      .matches(/^[0-9]{6}$/, " must be 6 digits long")
      .notRequired(),
  }),
});

export const inquirySchema = Yup.object().shape({
  inquiry_date: pastOrTodayDateValidation,
  store_id: Yup.string().required(" is required"),
  customer_name: usernameValidation("Customer Name", 3, 100),
  gstin: customerGstin,
  aadhar_no: aadhar_no,
  pan_no: pan_no,
  phone_no: customer_phone_no,
  billing_address: Yup.object().shape({
    state: Yup.string().notRequired(),
    city: Yup.string().notRequired(),
    street: Yup.string().notRequired(),
    street_line2: Yup.string().notRequired(),
    pincode: Yup.string()
      .matches(/^[0-9]{6}$/, " must be 6 digits long")
      .notRequired(),
  }),
  shipping_address: Yup.object().shape({
    state: Yup.string().notRequired(),
    city: Yup.string().notRequired(),
    street: Yup.string().notRequired(),
    street_line2: Yup.string().notRequired(),
    pincode: Yup.string()
      .matches(/^[0-9]{6}$/, " must be 6 digits long")
      .notRequired(),
  }),
});

export const transferSchema = Yup.object().shape({
  from_store_id: Yup.string()
    .required(" is required"),
  to_store_id: Yup.string()
    .required(" is required")
    .test(
      'different-from-store',
      'From Store and To Store cannot be the same',
      function (to_store_id) {
        const { from_store_id } = this.parent;
        return to_store_id !== from_store_id;
      }
    )
});

export const loginSchema = Yup.object().shape({
  email: Yup.string()
    .required(' is required')
    .test('is-email-or-username', ' Invalid email or username format', value => {
      if (!value) return true;
      if (value.includes('@')) {
        return Yup.string().email().isValidSync(value);
      }
      return value.trim().length >= 3;
    }),

  password: Yup.string()
    .min(8, " Min 8 characters required")
    .max(15, " Max 15 characters allowed")
    .required(" is required"),
});

export const userFilterSchema = Yup.object().shape({
  searchValue: Yup.string()
    .test("minOrEmpty", "Enter at least 3 characters or leave it empty", function (value) {
      return !value || value.length >= 3;
    }),
  role_id: Yup.number().nullable(),
  is_lock: Yup.string(),
  is_active: Yup.string()
});

export const changePasswordSchema = Yup.object().shape({
  oldPassword: Yup.string()
    .required(' is required')
    .min(8, " Min 8 characters required")
    .max(15, " Max 15 characters allowed"),
  newPassword: Yup.string()
    .min(8, " Min 8 characters required")
    .max(15, " Max 15 characters allowed")
    .test("uppercase", " Required 1 Caps", value =>
      /[A-Z]/.test(value || "")
    )
    .test("lowercase", "Required 1 small", value =>
      /[a-z]/.test(value || "")
    )
    .test("number", "Required 1 number", value =>
      /[0-9]/.test(value || "")
    )
    .test("special", "Required 1 special character", value =>
      /[#$^+=!*()@%&]/.test(value || "")
    )
    .required(" is required"),
  confirmPassword: Yup.string().oneOf([Yup.ref('newPassword')], ' must match newPassword')
    .required(' is required'),
});

export const resetPasswordSchema = Yup.object().shape({
  newPassword: Yup.string()
    .min(8, " Min 8 characters required")
    .max(15, " Max 15 characters allowed")
    .test("uppercase", " Required 1 Caps", value =>
      /[A-Z]/.test(value || "")
    )
    .test("lowercase", "Required 1 small", value =>
      /[a-z]/.test(value || "")
    )
    .test("number", "Required 1 number", value =>
      /[0-9]/.test(value || "")
    )
    .test("special", "Required 1 special character", value =>
      /[#$^+=!*()@%&]/.test(value || "")
    )
    .required(" is required"),
  confirmPassword: Yup.string().oneOf([Yup.ref('newPassword')], ' must match newPassword')
    .required(' is required'),
});

export const createValidationSchema = (fields: any[]) => {
  const schema: any = {};
  fields.forEach((field) => {
    if (validationSchemas[field]) {
      schema[field] = validationSchemas[field];
    }
  });
  return Yup.object().shape(schema);
};

export const vendorSchema = Yup.object().shape({
  vendor_email: Yup.string()
    .email("Invalid email address")
    .required("Email is required")
    .trim(),

  vendor_name: usernameValidation("Vendor Name", 3, 50),
  gstin: customerGstin,
  pan_no: pan_no,
  msme_number: udyam_no,
  bank_name: Yup.string()
    .nullable()
    .transform((v) => v?.trim())
    .min(3, "Must be at least 3 characters")
    .max(50, "Must be at most 50 characters")
    .matches(
      /^[A-Za-z0-9._]+( [A-Za-z0-9._]+)*$/,
      "Invalid bank name"
    )
    .test(
      "not-only-numbers",
      "Cannot be only numbers",
      (value) => !value || !/^[0-9]+$/.test(value)
    ),
  bank_account_no: Yup.string()
    .nullable()
    .transform((v) => v?.trim())
    .matches(/^[0-9]{9,18}$/, "Account number must be 9–18 digits")
    .notRequired(),

  ifsc_code: Yup.string()
    .nullable()
    .transform((v) => v?.toUpperCase().trim())
    .matches(
      /^[A-Z]{4}0[A-Z0-9]{6}$/,
      "Invalid IFSC Code format"
    )
    .notRequired(),

  // credit_limit: Yup.number()
  //     .integer("Credit limit must be a whole number")
  //     .min(0, "Credit limit cannot be negative")
  //     .required(" is required"),

  // terms_id: Yup.string()
  //     .required(" is required"),
}).test(
  "bank-details-complete",
  "Provide complete bank details (Account No, IFSC, Bank Name)",
  function (values) {
    const { bank_name, bank_account_no, ifsc_code } = values;

    const anyFilled = bank_name || bank_account_no || ifsc_code;
    const allFilled = bank_name && bank_account_no && ifsc_code;

    if (anyFilled && !allFilled) {
      return this.createError({
        path: "bank_account_no",
        message: "Incomplete bank details"
      });
    }

    return true;
  }
);

export const companySchema = Yup.object().shape({
  company_name: usernameValidation("Company Name", 3, 50),
  address: Yup.string()
    // .required(` is required`)
    .min(5, ` is too short`)
    .max(255, ` is too long`)
    .test(
      "valid-address",
      ` contains invalid characters`,
      (value) => {
        if (!value) return true;

        // Allow common address characters
        const regex = /^[A-Za-z0-9 ,.\-/#\n\r]+$/;
        return regex.test(value);
      }
    ),
  state: Yup.string().required(" is required"),
  city: Yup.string().required(" is required"),
  zipcode: Yup.string().required(" is required").matches(/^[0-9]{6}$/, " must be 6 digits long"),
  email: Yup.string()
    .email(' Invalid email address')
    .required(' is required'),
  phone: Yup.string()
    .matches(/^[0-9]{10}$/, " must be 10 digits long"),
  // .required(" is required"),
  gstin: customerGstin,
  msme_number: udyam_no,
});

export const getCustomerValidationSchema = (settings: any) => Yup.object().shape({
  customer_name: usernameValidation("Customer Name", 3, 100),
  phone_no: customer_phone_no,
  gstin: settings?.customer?.gstin === 1 ? customerGstin.required(" is required") : customerGstin,
  aadhar_no: settings?.customer?.aadhar === 1 ? aadhar_no.required(" is required") : aadhar_no,
  pan_no: settings?.customer?.pan === 1 ? pan_no.required(" is required") : pan_no,
  msme_number: settings?.customer?.msme === 1 ? udyam_no.required(" is required") : udyam_no,
});

export const getVendorSchema = (settings: any) => Yup.object().shape({
  vendor_email: Yup.string()
    .email("Invalid email address")
    .required("Email is required")
    .trim(),
  vendor_name: usernameValidation("Vendor Name", 3, 50),
  gstin: settings?.vendor?.gstin === 1 ? customerGstin.required(" is required") : customerGstin,
  pan_no: settings?.vendor?.pan === 1 ? pan_no.required(" is required") : pan_no,
  msme_number: settings?.vendor?.msme === 1 ? udyam_no.required(" is required") : udyam_no,
  bank_name: Yup.string()
    .nullable()
    .transform((v) => v?.trim())
    .min(3, "Must be at least 3 characters")
    .max(50, "Must be at most 50 characters")
    .matches(
      /^[A-Za-z0-9._]+( [A-Za-z0-9._]+)*$/,
      "Invalid bank name"
    )
    .test(
      "not-only-numbers",
      "Cannot be only numbers",
      (value) => !value || !/^[0-9]+$/.test(value)
    ),
  bank_account_no: Yup.string()
    .nullable()
    .transform((v) => v?.trim())
    .matches(/^[0-9]{9,18}$/, "Account number must be 9–18 digits")
    .notRequired(),
  ifsc_code: Yup.string()
    .nullable()
    .transform((v) => v?.toUpperCase().trim())
    .matches(
      /^[A-Z]{4}0[A-Z0-9]{6}$/,
      "Invalid IFSC Code format"
    )
    .notRequired(),
}).test(
  "bank-details-complete",
  "Provide complete bank details (Account No, IFSC, Bank Name)",
  function (values) {
    const { bank_name, bank_account_no, ifsc_code } = values;
    const anyFilled = bank_name || bank_account_no || ifsc_code;
    const allFilled = bank_name && bank_account_no && ifsc_code;
    if (anyFilled && !allFilled) {
      return this.createError({
        path: "bank_account_no",
        message: "Incomplete bank details"
      });
    }
    return true;
  }
);

export const getCompanySchema = (configs: any) => Yup.object().shape({
  company_name: usernameValidation("Company Name", 3, 50),
  address: Yup.string()
    .min(5, ` is too short`)
    .max(255, ` is too long`)
    .test(
      "valid-address",
      ` contains invalid characters`,
      (value) => {
        if (!value) return true;
        const regex = /^[A-Za-z0-9 ,.\-/#\n\r]+$/;
        return regex.test(value);
      }
    ),
  state: Yup.string().required(" is required"),
  city: Yup.string().required(" is required"),
  zipcode: Yup.string().required(" is required").matches(/^[0-9]{6}$/, " must be 6 digits long"),
  email: Yup.string()
    .email(' Invalid email address')
    .required(' is required'),
  phone: Yup.string()
    .matches(/^[0-9]{10}$/, " must be 10 digits long"),
  gstin: configs?.company?.gstin === 1 ? customerGstin.required(" is required") : customerGstin,
  msme_number: configs?.company?.msme === 1 ? udyam_no.required(" is required") : udyam_no,
});
