package com.examplesimpleshop.ecommerce.service;

import com.examplesimpleshop.ecommerce.dto.BrandRequest;
import com.examplesimpleshop.ecommerce.entity.Brand;
import com.examplesimpleshop.ecommerce.repository.BrandRepository;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class BrandService {

    private final BrandRepository brandRepository;

    public BrandService(BrandRepository brandRepository) {
        this.brandRepository = brandRepository;
    }

    public List<Brand> getAll(Boolean activeOnly) {
        if (Boolean.TRUE.equals(activeOnly)) {
            return brandRepository.findByActiveTrueOrderByDisplayOrderAscIdAsc();
        }
        return brandRepository.findAllByOrderByDisplayOrderAscIdAsc();
    }

    public Brand getById(Long id) {
        return brandRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Brand not found with id: " + id));
    }

    public Brand create(BrandRequest request) {
        String trimmedName = request.getName().trim();
        if (brandRepository.existsByNameIgnoreCase(trimmedName)) {
            throw new IllegalArgumentException("Brand name already exists.");
        }
        Brand brand = new Brand(
                trimmedName,
                request.getImageUrl().trim(),
                request.getDescription(),
                request.getActive() != null ? request.getActive() : true,
                request.getDisplayOrder() != null ? request.getDisplayOrder() : 0
        );
        return brandRepository.save(brand);
    }

    public Brand update(Long id, BrandRequest request) {
        Brand brand = getById(id);
        String trimmedName = request.getName().trim();
        if (brandRepository.existsByNameIgnoreCaseAndIdNot(trimmedName, id)) {
            throw new IllegalArgumentException("Brand name already exists.");
        }
        brand.setName(trimmedName);
        brand.setImageUrl(request.getImageUrl().trim());
        brand.setDescription(request.getDescription());
        if (request.getActive() != null) {
            brand.setActive(request.getActive());
        }
        if (request.getDisplayOrder() != null) {
            brand.setDisplayOrder(request.getDisplayOrder());
        }
        return brandRepository.save(brand);
    }

    public Brand toggleActive(Long id) {
        Brand brand = getById(id);
        brand.setActive(!Boolean.TRUE.equals(brand.getActive()));
        return brandRepository.save(brand);
    }

    public void delete(Long id) {
        Brand brand = getById(id);
        brandRepository.delete(brand);
    }
}
