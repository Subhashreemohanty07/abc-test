import { SIZE_GROUPS } from "../constants/productOptions";
import { VENDOR_PRODUCT_THEME } from "../constants/productTheme";

function SizeSelector({
  selectedSizes = [],
  onChange,
  theme = VENDOR_PRODUCT_THEME,
}) {
  const colors = {
    ...VENDOR_PRODUCT_THEME,
    ...theme,
  };

  return (
    <div className="col-12 text-start">
      <label className="form-label fw-semibold text-body">
        Available Sizes *
      </label>

      {SIZE_GROUPS.map((group) => (
        <div key={group.label} className="mb-3">

          <p className="small text-secondary fw-semibold mb-2">
            {group.label}
          </p>

          <div className="d-flex flex-wrap gap-2">
            {group.sizes.map((size) => {
              const isSelected = selectedSizes.includes(size);

              return (
                <button
                  key={size}
                  type="button"
                  className="btn btn-sm rounded-3 px-3 py-2"
                  aria-pressed={isSelected}
                  style={{
                    background: isSelected
                      ? colors.gradient
                      : "var(--bs-body-bg)",

                    color: isSelected
                      ? "#FFFFFF"
                      : "var(--bs-body-color)",

                    border: isSelected
                      ? `1px solid ${colors.primary}`
                      : `1px solid ${colors.border}`,

                    fontWeight: isSelected ? "600" : "400",
                    minWidth: "45px",
                    transition: "all 0.2s ease",
                  }}
                  onClick={() => {
                    const updatedSizes = isSelected
                      ? selectedSizes.filter(
                          (item) => item !== size
                        )
                      : [...selectedSizes, size];

                    onChange(updatedSizes);
                  }}
                >
                  {size}
                </button>
              );
            })}
          </div>

        </div>
      ))}
    </div>
  );
}

export default SizeSelector;