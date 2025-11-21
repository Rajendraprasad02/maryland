import React from "react";
import {
  Search,
  Facebook,
  Twitter,
  Rss,
  Phone,
  Calculator,
  FileText,
  Users,
} from "lucide-react";
import child from "../../assets/child.png";
import logo from "../../assets/marylogo.png";

export default function ChildSupportFull() {
  return (
    <div className="min-h-screen bg-gray-100 text-gray-800">
      {/* -------------------------------- HEADER ----------------------------------- */}
      <header className="bg-[#0e3a66] text-white">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
          {/* LEFT: LOGO + TITLE */}
          <div className="flex items-center space-x-3">
            <img src={logo} alt="Maryland Flag" className="w-18 h-12 rounded" />
            <div>
              <h1 className="text-xl font-bold">Maryland</h1>
              <p className="text-sm -mt-1">DEPARTMENT OF HUMAN SERVICES</p>
            </div>
          </div>

          {/* RIGHT: SEARCH + SOCIAL */}
          <div className="flex items-center space-x-4">
            {/* Search bar */}
            <div className="flex bg-white rounded overflow-hidden shadow">
              <input
                type="text"
                placeholder="Search"
                className="px-3 py-1 text-black outline-none"
              />
              <button className="px-3 bg-black text-white flex items-center">
                <Search size={18} />
              </button>
            </div>

            {/* Social Icons */}
            <div className="flex items-center space-x-2 text-gray-200">
              <Facebook className="cursor-pointer hover:text-white" size={20} />
              <Twitter className="cursor-pointer hover:text-white" size={20} />
              <Rss className="cursor-pointer hover:text-white" size={20} />
            </div>
          </div>
        </div>

        {/* NAVIGATION */}
        <nav className="bg-[#123b7a] text-white border-t border-white/20">
          <ul className="flex justify-center space-x-8 py-3 text-sm font-medium">
            <li className="hover:underline cursor-pointer">HOME</li>
            <li className="hover:underline cursor-pointer">ABOUT DHS</li>
            <li className="hover:underline cursor-pointer">SERVICES</li>
            <li className="hover:underline cursor-pointer">
              FINANCIAL ASSISTANCE
            </li>
            <li className="hover:underline cursor-pointer">DHS OVERSIGHT</li>
            <li className="hover:underline cursor-pointer">CONSENT DECREE</li>
            <li className="hover:underline cursor-pointer">LOCAL OFFICES</li>
            <li className="hover:underline cursor-pointer">BUSINESS CENTER</li>
            <li className="bg-white text-blue-800 px-3 py-1 rounded shadow cursor-pointer">
              SAFE HAVEN
            </li>
          </ul>
        </nav>
      </header>

      {/* ---------------------------- CHILD SUPPORT HEADER ---------------------------- */}
      <section className="bg-[#f7c877] border-y border-yellow-400 py-6">
        <div className="max-w-7xl mx-auto px-4 flex items-center space-x-3">
          <span className="text-4xl">🤝</span>
          <h2 className="text-3xl font-semibold">
            Child Support Administration
          </h2>
        </div>
      </section>

      {/* SUBMENU */}
      <div className="bg-[#eca637] text-black">
        <div className="max-w-7xl mx-auto px-4 py-2 flex space-x-6 text-sm font-medium overflow-x-auto">
          <span className="hover:underline cursor-pointer">
            Parents and Caregivers
          </span>
          <span className="hover:underline cursor-pointer">
            Noncustodial Parents
          </span>
          <span className="hover:underline cursor-pointer">Employers</span>
          <span className="hover:underline cursor-pointer">Estimators</span>
          <span className="hover:underline cursor-pointer">
            Child Support Resources
          </span>
          <span className="hover:underline cursor-pointer">Contact CSA</span>
          <span className="hover:underline cursor-pointer">
            Wells Fargo Bank Transition
          </span>
        </div>
      </div>

      {/* -------------------------------- MAIN CONTENT -------------------------------- */}
      <main className="max-w-7xl mx-auto px-4 py-10 grid grid-cols-1 md:grid-cols-3 gap-10">
        {/* -------------------- LEFT CONTENT -------------------- */}
        <div className="md:col-span-2 space-y-8">
          <div>
            <h3 className="text-2xl font-bold mb-4">Child Support Services</h3>
            <p className="text-gray-700 leading-7">
              Every child has a right to receive support from both parents even
              if the parents are separated, divorced, or never married. The
              Maryland Child Support Administration (CSA) works with both
              parents to provide the financial, medical and emotional support
              their children need to grow and thrive. With your help and
              cooperation, we will work to make this process as straightforward
              as possible.
            </p>
          </div>

          {/* Law Section 1 */}
          <div>
            <h4 className="text-lg font-semibold text-blue-800 border-b-2 border-yellow-500 inline-block">
              New Driver’s License Suspension Law
            </h4>

            <p className="mt-3">
              Maryland’s new Driver’s License Suspension law took effect October
              1, 2025. The new law changes how the Child Support Administration
              (CSA) works with Marylanders on child support orders through
              driver’s license suspension.
            </p>

            <div className="bg-[#eca637] p-4 text-center mt-4 font-semibold cursor-pointer hover:bg-[#dd941f] transition">
              New Driver’s License Suspension Law
            </div>
          </div>

          {/* Law Section 2 */}
          <div>
            <h4 className="text-lg font-semibold text-blue-800 border-b-2 border-yellow-500 inline-block">
              New Multifamily Adjustment Law
            </h4>

            <p className="mt-3">
              This new law changes how a parent’s financial responsibilities are
              factored into the child support guidelines, especially when they
              have children in multiple households.
            </p>

            <div className="bg-[#eca637] p-4 text-center mt-4 font-semibold cursor-pointer hover:bg-[#dd941f] transition">
              New Multifamily Adjustment Law
            </div>
          </div>

          {/* BANNER IMAGE */}
          <div className="mt-6">
            <img
              src={child}
              alt="Child Support Banner"
              className="rounded shadow"
            />
          </div>

          {/* ICON LINK GRID */}
          <div className="grid grid-cols-3 gap-4 mt-6">
            <IconBox
              label="Apply for Child Support"
              icon={<Users size={30} />}
            />
            <IconBox
              label="Make a Child Support Payment"
              icon={<FileText size={30} />}
            />
            <IconBox
              label="Estimate Child Support Amount"
              icon={<Calculator size={30} />}
            />
            <IconBox
              label="Report New Hires (For Employers)"
              icon={<FileText size={30} />}
            />
            <IconBox
              label="View Child Support Resources"
              icon={<FileText size={30} />}
            />
            <IconBox label="Contact CSA" icon={<Phone size={30} />} />
          </div>

          <p className="text-blue-700 underline cursor-pointer mt-6">
            What is Child Support?
          </p>
        </div>

        {/* -------------------- RIGHT SIDEBAR -------------------- */}
        <aside className="space-y-8">
          <div>
            <h4 className="text-xl font-bold text-red-600">
              DHS General Information
            </h4>
            <p className="text-gray-600 text-sm mt-2 font-semibold">
              Find It Fast
            </p>

            <ul className="mt-3 space-y-2 text-blue-800 text-sm">
              <li className="hover:underline cursor-pointer">
                Child Support Administration
              </li>
              <li className="hover:underline cursor-pointer">
                Supplemental Nutrition Assistance Program
              </li>
              <li className="hover:underline cursor-pointer">
                Reporting Suspected Child Abuse or Neglect
              </li>
              <li className="hover:underline cursor-pointer">
                Applying for Energy Assistance?
              </li>
              <li className="hover:underline cursor-pointer">
                Medical Assistance
              </li>
              <li className="hover:underline cursor-pointer">Careers</li>
              <li className="hover:underline cursor-pointer">Adult Services</li>
            </ul>
          </div>

          {/* RED ALERT BOX */}
          <div className="bg-red-600 text-white p-4 rounded shadow text-center font-semibold cursor-pointer hover:bg-red-700">
            Report Child Abuse or Neglect
          </div>

          {/* TOOLS */}
          <div>
            <h4 className="text-red-600 font-bold">Tools</h4>
            <ul className="mt-2 space-y-2 text-blue-800 text-sm">
              <li className="hover:underline cursor-pointer">
                Apply for Benefits
              </li>
              <li className="hover:underline cursor-pointer">
                Eligibility Check
              </li>
              <li className="hover:underline cursor-pointer">
                Resource Manuals
              </li>
              <li className="hover:underline cursor-pointer">
                Online Support Info
              </li>
            </ul>
          </div>

          {/* SAFETY */}
          <div>
            <h4 className="text-red-600 font-bold">Safety and Protection</h4>
            <ul className="mt-2 space-y-2 text-blue-800 text-sm">
              <li className="hover:underline cursor-pointer">
                Report Neglect and Abuse
              </li>
              <li className="hover:underline cursor-pointer">Report Fraud</li>
              <li className="hover:underline cursor-pointer">
                Alternative Response
              </li>
              <li className="hover:underline cursor-pointer">
                Child Safety Brochure
              </li>
            </ul>
          </div>
        </aside>
      </main>

      {/* -------------------------------- FOOTER -------------------------------- */}
      <footer className="bg-black text-gray-300 py-6 mt-10">
        <div className="max-w-7xl mx-auto px-4 text-sm">
          <div className="flex justify-between flex-wrap">
            <div className="space-y-2">
              <p>Contact Us | Privacy | Accessibility</p>
              <p>25 South Charles Street, Baltimore, MD 21201</p>
              <p>1-800-332-6347 | TTY: 1-800-735-2258</p>
              <p>© 2025 Maryland.gov</p>
            </div>

            <div className="flex space-x-3 mt-4 md:mt-0">
              <Facebook className="cursor-pointer hover:text-white" />
              <Twitter className="cursor-pointer hover:text-white" />
              <Rss className="cursor-pointer hover:text-white" />
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}

/* ICON BOX COMPONENT */
function IconBox({ label, icon }) {
  return (
    <div className="bg-white p-4 rounded shadow text-center cursor-pointer hover:bg-gray-50 transition">
      <div className="flex justify-center mb-2 text-blue-700">{icon}</div>
      <p className="text-sm font-semibold">{label}</p>
    </div>
  );
}
