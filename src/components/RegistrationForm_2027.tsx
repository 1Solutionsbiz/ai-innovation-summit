import React, { useState, useEffect } from "react";
import axios from "axios";
import ReCAPTCHA from "react-google-recaptcha";
import { Link } from "react-router-dom";
// a

const RECAPTCHA_SITE_KEY = "6LfhcysrAAAAAGAo4G_2kXen3oBn290aZNX7caV_";

const BLOCKED_EMAIL_DOMAINS = [
  "gmail.com",
  "yahoo.com",
  "outlook.com",
  "hotmail.com",
  "live.com",
  "msn.com",
  "icloud.com",
  "me.com",
  "proton.me",
  "protonmail.com",
  "zoho.com",
  "zohomail.com",
  "rediffmail.com",
  "aol.com",
];

const isPersonalEmailDomain = (email: string): boolean => {
  const domain = email.trim().toLowerCase().split("@")[1];
  return !!domain && BLOCKED_EMAIL_DOMAINS.includes(domain);
};

const isValidEmailFormat = (email: string): boolean =>
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());

interface FormDataType {
  name: string;
  designation: string;

  organization: string;
  industry: string;
  employeeSize: string;
  phoneNumber: string;
  officialEmail: string;
  personalEmail: string;
  city: string;
  pincode: string;
  dob: string;
  parallelTrack: string;

  ageAcknowledged: boolean;
  termsAccepted: boolean;
  // detailsDisclosure: boolean;
  dataConsent: boolean; // New field
  marketingConsent: boolean; // New field
  sponsorSharingConsent: boolean; // New field
  utm_campaign_temp: string;
  utm_medium_temp: string;
  utm_source_temp: string;
  utm_content_temp: string;
  utm_term_temp: string;
  utm_id_temp: string;
  landing_page_temp: string;
  conversion_page_temp: string;
  ip_address: string;
}

export const BengaluruJune26RegisterForm: React.FC = () => {
  const [formData, setFormData] = useState<FormDataType>({
    name: "",
    designation: "",

    organization: "",
    industry: "",
    employeeSize: "",
    phoneNumber: "",
    officialEmail: "",
    personalEmail: "",
    city: "",

    pincode: "",
    dob: "",
    parallelTrack: "",
    ageAcknowledged: false,
    termsAccepted: false,
    // detailsDisclosure: false,
    dataConsent: true, // Pre-checked
    marketingConsent: true, // Pre-checked
    sponsorSharingConsent: true, // Pre-checked
    utm_campaign_temp: "",
    utm_medium_temp: "",
    utm_source_temp: "",
    utm_content_temp: "",
    utm_term_temp: "",
    utm_id_temp: "",
    landing_page_temp: "",
    conversion_page_temp: "",
    ip_address: "",
  });

  const [errors, setErrors] = useState<
    Partial<Record<keyof FormDataType, string>>
  >({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [recaptchaToken, setRecaptchaToken] = useState<string | null>(null);

  const industries = [
    "Media & Entertainment",
    "Retail",
    "Manufacturing",
    "Automotive",
    "Telecom",
    "Ecommerce",
    "Oil & Gas",
    "IT",
    "Healthcare",
    "Real Estate",
    "Other",
  ];
  // const employeeSizes = ["0-100", "100-200", "200-300", "300-400", "400-500", "500-1000", "1000-5000", "5000+"];
  const employeeSizes = [
    "0-500",
    "500-2000",
    "2000-5000",
    "5000-10000",
    "10000+",
  ];

  useEffect(() => {
    const queryParams = new URLSearchParams(window.location.search);
    setFormData((prev) => ({
      ...prev,
      utm_campaign_temp: queryParams.get("utm_campaign") || "",
      utm_medium_temp: queryParams.get("utm_medium") || "",
      utm_source_temp: queryParams.get("utm_source") || "",
      utm_content_temp: queryParams.get("utm_content") || "",
      utm_term_temp: queryParams.get("utm_term") || "",
      utm_id_temp: queryParams.get("utm_id") || "",
      landing_page_temp: document.referrer || "",
      conversion_page_temp: window.location.href,
    }));

    fetch("https://api.ipify.org?format=json")
      .then((res) => res.json())
      .then((data) => {
        setFormData((prev) => ({ ...prev, ip_address: data.ip || "" }));
      });
  }, []);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>,
  ) => {
    const { name, value, type } = e.target;
    const checked = (e.target as HTMLInputElement).checked;
    setFormData((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  const validate = (): boolean => {
    const newErrors: Partial<Record<keyof FormDataType, string>> = {};

    for (const key in formData) {
      const val = formData[key as keyof FormDataType];

      const isOptional =
        key === "personalEmail" ||
        key.endsWith("_temp") ||
        key === "ip_address" ||
        key === "dataConsent" ||
        key === "marketingConsent" ||
        key === "sponsorSharingConsent";

      if (!isOptional) {
        if (key === "termsAccepted" && !val) {
          newErrors[key as keyof FormDataType] = "This field is required.";
        } else if (typeof val === "string" && !val.trim()) {
          newErrors[key as keyof FormDataType] = "This field is required.";
        }
      }
      if (!formData.dob) {
        newErrors.dob = "Please provide your date of birth.";
      }
      if (!formData.ageAcknowledged) {
        newErrors.ageAcknowledged = "You must confirm you are 18 or older.";
      }
    }

    // Official email validation
    if (formData.officialEmail.trim()) {
      if (!isValidEmailFormat(formData.officialEmail)) {
        newErrors.officialEmail = "Please enter a valid email address.";
      } else if (isPersonalEmailDomain(formData.officialEmail)) {
        newErrors.officialEmail = "Please use your official Email id.";
      }
    }

    setErrors(newErrors);

    // if (!recaptchaToken) {
    //   setServerError("Please complete the reCAPTCHA.");
    //   return false;
    // }

    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setServerError(null);
    setSuccessMessage(null);

    if (!validate()) return;

    setSubmitting(true);
    try {
      // Map frontend camelCase to backend snake_case
      const payload = {
        ...formData,
        official_email: formData.officialEmail,
        phone_number: formData.phoneNumber,
        personal_email: formData.personalEmail,
        recaptchaToken,
      };
      delete payload.officialEmail;
      delete payload.personalEmail;
      delete payload.phoneNumber;



      // const API_URL = "https://observant-mediumvioletred-oyster-82.hostingersite.com/";
      const API_URL = "http://localhost/Singhaniya/Ai-Innovation/aiinnovation_core_api/";
      const response = await axios.post(API_URL, payload, {
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
          },
        });

        if (response.data.success) {
          alert(response.data.message);
        } else {
          alert(response.data.message);
        }


      // setSuccessMessage(resp.data.message || "Thank You for Registering – Pending Confirmation. You will receive a confirmation email once your registration is approved.");
      alert(
        "Thank You for Registering – Pending Confirmation. You will receive a confirmation email once your registration is approved.",
      );

      setFormData({
        name: "",
        designation: "",

        organization: "",
        industry: "",
        employeeSize: "",
        phoneNumber: "",
        officialEmail: "",
        personalEmail: "",
        city: "",
        dob: "",
        parallelTrack: "",
        pincode: "",
        termsAccepted: false,
        ageAcknowledged: false,
        // detailsDisclosure: false,
        dataConsent: true,
        marketingConsent: true,
        sponsorSharingConsent: true,
        utm_campaign_temp: "",
        utm_medium_temp: "",
        utm_source_temp: "",
        utm_content_temp: "",
        utm_term_temp: "",
        utm_id_temp: "",
        landing_page_temp: "",
        conversion_page_temp: "",
        ip_address: "",
      });
      setErrors({});
      setRecaptchaToken(null);


    } catch (err: any) {
      console.error("Registration API Error:", err);

      console.log("Response Status:", err.response?.status);
      console.log("Response Data:", err.response?.data);
      console.log("Request URL:", err.config?.url);

      setServerError(
        err.response?.data?.message ||
        err.message ||
        "Something went wrong. Please try again."
      );

    } finally {
      setSubmitting(false);
    }


    // } catch (err: any) {
    //   console.error(err);
    //   if (err.response?.status === 422 && err.response?.data?.message) {
    //     const srvErrs: Partial<Record<keyof FormDataType, string>> = {};
    //     if (err.response.data.errors) {
    //       // Map backend snake_case to frontend camelCase
    //       for (const field in err.response.data.errors) {
    //         const frontendField = field.replace(/_([a-z])/g, (_, letter) =>
    //           letter.toUpperCase(),
    //         );
    //         srvErrs[frontendField as keyof FormDataType] =
    //           err.response.data.errors[field][0];
    //       }
    //     } else {
    //       setServerError(err.response.data.message);
    //     }
    //     setErrors(srvErrs);
    //   } else {
    //     setServerError(
    //       err.response?.data?.message ||
    //         "Something went wrong. Please try again.",
    //     );
    //   }
    // } finally {
    //   setSubmitting(false);
    // }


  };

  const getEighteenYearsAgo = () => {
    const today = new Date();
    today.setFullYear(today.getFullYear() - 18);
    return today.toISOString().split("T")[0];
  };

  const maxDob = getEighteenYearsAgo();

  return (
    <section
      className="zindex2 relative overflow-hidden bg-[#020617] px-4 py-20 text-white sm:px-6"
      id="register"
    >
      <div className="pointer-events-none absolute inset-0 opacity-40 [background-image:linear-gradient(rgba(99,102,241,0.08)_1px,transparent_1px),linear-gradient(90deg,rgba(99,102,241,0.08)_1px,transparent_1px)] [background-size:42px_42px]" />
      <div className="relative mx-auto max-w-5xl overflow-hidden rounded-2xl border border-indigo-400/30 bg-slate-950/90 p-5 shadow-[0_0_80px_rgba(37,99,235,0.18)] sm:p-8 lg:p-12">
        <div className="mb-10 text-center">
          <p className="mb-3 text-xs font-bold uppercase tracking-[0.35em] text-[#e92630]">
            AI Innovation Summit | Delhi-NCR
          </p>
          <h2 className="text-3xl font-bold leading-tight text-white sm:text-4xl lg:text-5xl">
            Express Your Interest To Attend The Summit
          </h2>
          <p className="mx-auto mt-4 max-w-2xl text-sm leading-6 text-slate-400">
            Join senior technology and business leaders shaping the next era of
            intelligent enterprise.
          </p>
        </div>

        {serverError && (
          <div className="mb-6 rounded-lg border border-red-400/40 bg-red-500/10 px-4 py-3 text-center text-sm text-red-300">
            {serverError}
          </div>
        )}
        {successMessage && (
          <div className="mb-6 rounded-lg border border-emerald-400/40 bg-emerald-500/10 px-4 py-3 text-center text-sm text-emerald-300">
            {successMessage}
          </div>
        )}

        <form
          onSubmit={handleSubmit}
          noValidate
          className="grid grid-cols-1 gap-x-6 gap-y-5 md:grid-cols-2"
        >
          {/* Hidden Fields */}
          <input
            type="hidden"
            name="utm_campaign_temp"
            value={formData.utm_campaign_temp}
          />
          <input
            type="hidden"
            name="utm_medium_temp"
            value={formData.utm_medium_temp}
          />
          <input
            type="hidden"
            name="utm_source_temp"
            value={formData.utm_source_temp}
          />
          <input
            type="hidden"
            name="utm_content_temp"
            value={formData.utm_content_temp}
          />
          <input
            type="hidden"
            name="utm_term_temp"
            value={formData.utm_term_temp}
          />
          <input
            type="hidden"
            name="utm_id_temp"
            value={formData.utm_id_temp}
          />
          <input
            type="hidden"
            name="landing_page_temp"
            value={formData.landing_page_temp}
          />
          <input
            type="hidden"
            name="conversion_page_temp"
            value={formData.conversion_page_temp}
          />
          <input type="hidden" name="ip_address" value={formData.ip_address} />

          {/* Input Fields */}
          {[
            { name: "name", label: "Name" },
            { name: "designation", label: "Designation" },
            { name: "organization", label: "Organization" },
            // { name: "phoneNumber", label: "Phone Number" },
            // { name: "officialEmail", label: "Official Email" },
            // { name: "personalEmail", label: "Personal Email (optional)" },
            // { name: "city", label: "City" },
            // { name: "pincode", label: "Pincode" }
          ].map((field) => (
            <div key={field.name}>
              <label className="mb-2 block text-sm font-semibold text-slate-200">
                {field.label} *
              </label>
              <input
                type={
                  field.name.includes("Email")
                    ? "email"
                    : field.name.includes("Number")
                      ? "tel"
                      : "text"
                }
                name={field.name}
                value={formData[field.name as keyof FormDataType] as string}
                onChange={handleChange}
                className="w-full rounded-lg border border-slate-700 bg-slate-900 px-4 py-3 text-sm text-white outline-none transition placeholder:text-slate-500 focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/20"
              />
              {errors[field.name as keyof FormDataType] && (
                <p className="mt-1 text-sm text-red-400">
                  {errors[field.name as keyof FormDataType]}
                </p>
              )}
            </div>
          ))}

          {/* Employee Size */}
          <div>
            <label className="mb-2 block text-sm font-semibold text-slate-200">
              Employee Size *
            </label>
            <select
              name="employeeSize"
              value={formData.employeeSize}
              onChange={handleChange}
              className="w-full rounded-lg border border-slate-700 bg-slate-900 px-4 py-3 text-sm text-white outline-none transition focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/20"
            >
              <option value="">Select Size</option>
              {employeeSizes.map((size) => (
                <option key={size} value={size}>
                  {size}
                </option>
              ))}
            </select>
            {errors.employeeSize && (
              <p className="mt-1 text-sm text-red-400">{errors.employeeSize}</p>
            )}
          </div>

          {[
            {
              name: "officialEmail",
              label: "Official Email",
              placeholder: "Please use your official Email id",
            },
            { name: "phoneNumber", label: "Phone Number", placeholder: "" },
            { name: "city", label: "City", placeholder: "" },
            { name: "pincode", label: "Pincode", placeholder: "" },
          ].map((field) => (
            <div key={field.name}>
              <label className="mb-2 block text-sm font-semibold text-slate-200">
                {field.label} *
              </label>
              <input
                type={
                  field.name.includes("Email")
                    ? "email"
                    : field.name.includes("Number")
                      ? "tel"
                      : "text"
                }
                name={field.name}
                value={formData[field.name as keyof FormDataType] as string}
                onChange={handleChange}
                placeholder={field.placeholder}
                className="w-full rounded-lg border border-slate-700 bg-slate-900 px-4 py-3 text-sm text-white outline-none transition placeholder:text-slate-500 focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/20"
              />
              {errors[field.name as keyof FormDataType] && (
                <p className="mt-1 text-sm text-red-400">
                  {errors[field.name as keyof FormDataType]}
                </p>
              )}
            </div>
          ))}

          {/* Industry */}
          <div>
            <label className="mb-2 block text-sm font-semibold text-slate-200">
              Industry *
            </label>
            <select
              name="industry"
              value={formData.industry}
              onChange={handleChange}
              className="w-full rounded-lg border border-slate-700 bg-slate-900 px-4 py-3 text-sm text-white outline-none transition focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/20"
            >
              <option value="">Select Industry</option>
              {industries.map((i) => (
                <option key={i} value={i}>
                  {i}
                </option>
              ))}
            </select>
            {errors.industry && (
              <p className="mt-1 text-sm text-red-400">{errors.industry}</p>
            )}
          </div>

          {/* date of birth  */}
          <div>
            <label className="mb-2 block text-sm font-semibold text-slate-200">
              Birth Year *
            </label>
            {/* <input
            type="number"
            name="dob"
            value={formData.dob}
            onChange={handleChange}
            min="1900"
            max={new Date().getFullYear()}
            placeholder="YYYY"
            className="w-full border border-gray-300 rounded px-3 py-2 text-black"
          /> */}
            <input
              type="number"
              name="dob"
              value={formData.dob}
              onChange={(e) => {
                let val = e.target.value;
                if (val.length > 4) val = val.slice(0, 4);
                setFormData((prev) => ({ ...prev, dob: val }));
              }}
              min="1900"
              max={new Date().getFullYear()}
              placeholder="YYYY"
              className="w-full rounded-lg border border-slate-700 bg-slate-900 px-4 py-3 text-sm text-white outline-none transition focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/20"
            />

            {/*             
            <label className="block mb-1 font-semibold ">Date of Birth</label>
            <input
              type="date"
              name="dob"
              value={formData.dob}
              onChange={handleChange}
              max={maxDob} // ✅ limit date to 18+ years only
              className="w-full border border-gray-300 rounded px-3 py-2 text-black"
            /> */}

            {errors.dob && (
              <p className="mt-1 text-sm text-red-400">{errors.dob}</p>
            )}
          </div>

          {/* Linked In URL */}
          <div className="md:col-span-2">
            {[
              // { name: "name", label: "Name" },
              // { name: "designation", label: "Designation" },
              // { name: "organization", label: "Organization" },
              // { name: "phoneNumber", label: "Phone Number" },
              // { name: "officialEmail", label: "Official Email" },
              { name: "personalEmail", label: "Linkedin URL -" },
              // { name: "city", label: "City" },
              // { name: "pincode", label: "Pincode" }
            ].map((field) => (
              <div key={field.name}>
                <label className="mb-2 block text-sm font-semibold text-slate-200">
                  {field.label}
                </label>
                <input
                  type="text"
                  name={field.name}
                  value={formData[field.name as keyof FormDataType] as string}
                  onChange={handleChange}
                  className="w-full rounded-lg border border-slate-700 bg-slate-900 px-4 py-3 text-sm text-white outline-none transition placeholder:text-slate-500 focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/20"
                />
                {errors[field.name as keyof FormDataType] && (
                  <p className="mt-1 text-sm text-red-400">
                    {errors[field.name as keyof FormDataType]}
                  </p>
                )}
              </div>
            ))}
          </div>
          {/* Linked In URL */}

          {/* Parallel Track Selection */}
          <div className="rounded-xl border border-indigo-400/30 bg-indigo-950/25 p-5 md:col-span-2">
            <label className="mb-3 block text-sm font-semibold text-white">
              Which Parallel Industry Track do you wish to attend? *
            </label>
            <div className="space-y-3">
              <label className="flex cursor-pointer items-start gap-3 text-sm text-slate-200">
                <input
                  type="radio"
                  name="parallelTrack"
                  value="AI Security"
                  checked={formData.parallelTrack === "AI Security"}
                  onChange={handleChange}
                  className="mt-1"
                />
                <span>Track A: AI Security</span>
              </label>

              <label className="flex cursor-pointer items-start gap-3 text-sm text-slate-200">
                <input
                  type="radio"
                  name="parallelTrack"
                  value="Autonomous Industry Manufacturing"
                  checked={
                    formData.parallelTrack ===
                    "Autonomous Industry Manufacturing"
                  }
                  onChange={handleChange}
                  className="mt-1"
                />
                <span>Track B: Autonomous Industry Manufacturing</span>
              </label>

              <label className="flex cursor-pointer items-start gap-3 text-sm text-slate-200">
                <input
                  type="radio"
                  name="parallelTrack"
                  value="Enterprise AI in Action Agents"
                  checked={
                    formData.parallelTrack === "Enterprise AI in Action Agents"
                  }
                  onChange={handleChange}
                  className="mt-1"
                />
                <span>Track C: Enterprise AI in Action Agents</span>
              </label>
            </div>

            {errors.parallelTrack && (
              <p className="mt-1 text-sm text-red-400">
                {errors.parallelTrack}
              </p>
            )}
          </div>

          {/* Terms and Disclosure */}
          <div className="border-t border-slate-800 pt-5 md:col-span-2">
            <label className="flex cursor-pointer items-start gap-3 text-sm leading-6 text-slate-300">
              <input
                type="checkbox"
                name="termsAccepted"
                checked={formData.termsAccepted}
                onChange={handleChange}
                className="mt-1"
              />
              <span>
                I have read & agree with{" "}
                <Link
                  to="/terms-and-conditions"
                  className="font-semibold text-[#e92630] hover:text-[#e92630]"
                >
                  Terms & Conditions
                </Link>{" "}
                *
              </span>
            </label>
            {errors.termsAccepted && (
              <p className="mt-1 text-sm text-red-400">
                {errors.termsAccepted}
              </p>
            )}
          </div>
          <div className="md:col-span-2">
            <label className="flex cursor-pointer items-start gap-3 text-sm leading-6 text-slate-300">
              <input
                type="checkbox"
                name="ageAcknowledged"
                checked={formData.ageAcknowledged}
                onChange={handleChange}
                className="mt-1"
              />
              <span>
                I acknowledge that I am 18 years of age or older and eligible to
                participate. *
              </span>
            </label>
            {errors.ageAcknowledged && (
              <p className="mt-1 text-sm text-red-400">
                {errors.ageAcknowledged}
              </p>
            )}
          </div>

          {/* <div className="md:col-span-2">
            <label className="flex items-start space-x-3">
              <input
                type="checkbox"
                name="detailsDisclosure"
                checked={formData.detailsDisclosure}
                onChange={handleChange}
                className="mt-1"
              />
              <span>I agree to the disclosure of details</span>
            </label>
            {errors.detailsDisclosure && <p className="text-red-400 text-sm mt-1">{errors.detailsDisclosure}</p>}
          </div> */}
          {/* New Consent Checkboxes */}
          <div className="md:col-span-2 rounded-lg bg-slate-900/60 p-4">
            <label className="flex cursor-pointer items-start gap-3 text-sm leading-6 text-slate-400">
              <input
                type="checkbox"
                name="dataConsent"
                checked={formData.dataConsent}
                onChange={handleChange}
                className="mt-1"
              />
              <span>
                I consent to the collection and processing of my personal data
                by The Guild (Polygon Media Pvt. Ltd.) for the purpose of
                registering and communicating with me regarding this event. I
                have read and agree to the{" "}
                <Link
                  to="/privacy-policy"
                  className="font-semibold text-[#e92630] hover:text-[#e92630]"
                >
                  {" "}
                  Privacy Policy
                </Link>
                .
              </span>
            </label>
          </div>

          <div className="md:col-span-2 rounded-lg bg-slate-900/60 p-4">
            <label className="flex cursor-pointer items-start gap-3 text-sm leading-6 text-slate-400">
              <input
                type="checkbox"
                name="marketingConsent"
                checked={formData.marketingConsent}
                onChange={handleChange}
                className="mt-1"
              />
              <span>
                I would like to receive occasional updates, insights, and
                promotional content from The Guild and its platforms, including
                SME Futures, Guild Live, and CIO Guild.
              </span>
            </label>
          </div>

          <div className="md:col-span-2 rounded-lg bg-slate-900/60 p-4">
            <label className="flex cursor-pointer items-start gap-3 text-sm leading-6 text-slate-400">
              <input
                type="checkbox"
                name="sponsorSharingConsent"
                checked={formData.sponsorSharingConsent}
                onChange={handleChange}
                className="mt-1"
              />
              <span>
                I agree to have my name, designation, and company shared with
                select sponsors or partners of this event for relevant business
                communication.
              </span>
            </label>
          </div>
          {/* reCAPTCHA */}
          <div className="md:col-span-2 flex justify-center rounded-lg border border-slate-800 bg-slate-900/50 p-4">
            {/* <ReCAPTCHA
              sitekey={RECAPTCHA_SITE_KEY}
              onChange={(token) => setRecaptchaToken(token)}
              theme="dark"
            /> */}
          </div>

          {/* Submit */}
          <div className="md:col-span-2 pt-2 text-center">
            <button
              type="submit"
              disabled={submitting}
              className="btn-bg register-btn min-w-44 py-3 text-sm font-bold uppercase tracking-widest transition hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? "Submitting..." : "Submit"}
            </button>
            <p className="mx-auto mt-4 max-w-3xl text-xs leading-5 text-slate-500">
              You can withdraw your consent at any time by contacting us at
              guildconferences@guildlive.com. All data will be processed in
              accordance with The Guild's{" "}
              <Link
                to="/privacy-policy"
                className="text-[#e92630] hover:text-[#e92630]"
              >
                {" "}
                Privacy Policy
              </Link>{" "}
              and applicable data protection laws.
            </p>
          </div>
        </form>
      </div>
    </section>

    // <section className="bg-black p-10 md:p-40" id="register">
    //   <div className="bg-black  text-neon-blue rounded-lg text-center text-4xl md:text-6xl font-bold shadow-lg mx-auto">
    //     Registration Closed
    //   </div>
    // </section>
  );
};
