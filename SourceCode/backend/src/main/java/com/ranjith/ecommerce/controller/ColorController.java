package com.ranjith.ecommerce.controller;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.ranjith.ecommerce.entity.Color;
import com.ranjith.ecommerce.repository.ColorRepo;

@RestController
@RequestMapping("/api/colors")
public class ColorController {

    @Autowired
    private ColorRepo colorRepo;

    @GetMapping
    public List<Color> getAllColors() {
        return colorRepo.findAll();
    }
}